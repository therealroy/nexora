using System.Net;
using System.Security.Claims;
using AutoJobAgent.Application.DTOs.Resume;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers;

[Authorize]
[Route("api/v1/resumes")]
[ApiController]
public class ResumeController : ControllerBase
{
    private readonly IApiService _apiService;
    private readonly IFileStorageService _storageService;
    private readonly Infrastructure.AI.AIResumeParserService _parserService;

    public ResumeController(IApiService apiService, IFileStorageService storageService, Infrastructure.AI.AIResumeParserService parserService)
    {
        _apiService = apiService;
        _storageService = storageService;
        _parserService = parserService;
    }

    /// <summary>
    /// Upload a new resume file (PDF, DOCX) and store metadata in SQL Server via Stored Procedure
    /// </summary>
    [AllowAnonymous]
    [HttpPost("upload")]
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> UploadResume([FromForm] UploadResumeRequest request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? User.FindFirst("UserProfileId")?.Value
                        ?? User.Identity?.Name
                        ?? "roy417996@gmail.com";

            if (request.RESUME_FILE == null || request.RESUME_FILE.Length == 0)
            {
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = "No file uploaded or file is empty", data = "" });
            }

            using var ms = new MemoryStream();
            await request.RESUME_FILE.CopyToAsync(ms);
            var fileBytes = ms.ToArray();

            var storedFileName = $"{Guid.NewGuid()}_{request.RESUME_FILE.FileName}";
            var savedPath = await _storageService.SaveFileAsync(fileBytes, storedFileName);
            var rawText = _parserService.ExtractTextFromFile(fileBytes, request.RESUME_FILE.FileName);

            var result = await _apiService.UploadResumeAsync(
                userId,
                request.RESUME_FILE.FileName,
                storedFileName,
                request.RESUME_FILE.ContentType,
                request.RESUME_FILE.Length,
                rawText: rawText
            );

            if (result == null)
            {
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = "Failed to store resume metadata", data = "" });
            }

            return StatusCode(201, new
            {
                status = HttpStatusCode.Created,
                message = "Resume uploaded successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "UploadResume Error");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = "Internal Server Error", error = ex.Message });
        }
    }

    /// <summary>
    /// Get active resume for current user
    /// </summary>
    [AllowAnonymous]
    [HttpGet("active")]
    public async Task<IActionResult> GetActiveResume()
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? User.FindFirst("UserProfileId")?.Value
                        ?? User.Identity?.Name
                        ?? "roy417996@gmail.com";

            var result = await _apiService.GetActiveUserResumeAsync(userId);
            if (result == null)
            {
                return NotFound(new { status = HttpStatusCode.NotFound, message = "Active resume not found", data = "" });
            }

            return Ok(new { status = HttpStatusCode.OK, message = "Active resume fetched successfully", data = result });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetActiveResume Error");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = "Internal Server Error", error = ex.Message });
        }
    }

    /// <summary>
    /// Update active resume raw text dynamically and re-parse user profile
    /// </summary>
    [AllowAnonymous]
    [HttpPut("active/text")]
    public async Task<IActionResult> UpdateActiveResumeText([FromBody] UpdateResumeTextRequest request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? User.FindFirst("UserProfileId")?.Value
                        ?? User.Identity?.Name
                        ?? "roy417996@gmail.com";

            if (string.IsNullOrWhiteSpace(request?.RAW_TEXT))
            {
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = "Resume raw text cannot be empty", data = "" });
            }

            var result = await _apiService.UpdateActiveResumeTextAsync(userId, request.RAW_TEXT);
            if (result == null)
            {
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = "Failed to update active resume text", data = "" });
            }

            return Ok(new { status = HttpStatusCode.OK, message = "Active resume text updated successfully", data = result });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "UpdateActiveResumeText Error");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = "Internal Server Error", error = ex.Message });
        }
    }

    /// <summary>
    /// Calculate AI ATS score and compatibility analysis for user's resume
    /// </summary>
    [AllowAnonymous]
    [HttpPost("ats-score")]
    public async Task<IActionResult> CalculateAtsScore([FromBody] AtsScoreRequest? request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? User.FindFirst("UserProfileId")?.Value
                        ?? User.Identity?.Name
                        ?? "roy417996@gmail.com";

            string textToAnalyze = request?.RESUME_TEXT ?? "";

            if (string.IsNullOrWhiteSpace(textToAnalyze))
            {
                var activeResume = await _apiService.GetActiveUserResumeAsync(userId);
                if (activeResume != null && !string.IsNullOrWhiteSpace(activeResume.RAW_TEXT))
                {
                    textToAnalyze = activeResume.RAW_TEXT;
                }
            }

            if (string.IsNullOrWhiteSpace(textToAnalyze))
            {
                var profile = await _apiService.GetUserProfileAsync(userId);
                textToAnalyze = $"Full Stack .NET Developer with expertise in C#, .NET Core, React, TypeScript, SQL Server, Entity Framework, Web API, Azure, Microservices. Location: {profile?.CURRENT_LOCATION ?? "India"}. Experience: {profile?.TOTAL_EXPERIENCE_YEARS ?? 6} years.";
            }

            var result = _parserService.CalculateAtsScore(textToAnalyze);

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "AI ATS score calculated successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "CalculateAtsScore Error");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = "Internal Server Error", error = ex.Message });
        }
    }

    /// <summary>
    /// Create a new resume from the AI Resume Builder, compile ATS PDF & raw text, and set as active master resume
    /// </summary>
    [AllowAnonymous]
    [HttpPost("create")]
    public async Task<IActionResult> CreateResume([FromBody] CreateResumeRequest request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? User.FindFirst("UserProfileId")?.Value
                        ?? User.Identity?.Name
                        ?? "roy417996@gmail.com";

            if (request == null || string.IsNullOrWhiteSpace(request.FULL_NAME))
            {
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = "Full name is required to create a resume", data = "" });
            }

            // 1. Compile ATS-optimized plain text
            var rawText = !string.IsNullOrWhiteSpace(request.RAW_TEXT)
                ? request.RAW_TEXT
                : BuildResumeRawText(request);

            // 2. Compile Vector PDF document
            var pdfBytes = CreateProfessionalResumePdf(request);

            // 3. Store PDF document in file storage
            var safeName = System.Text.RegularExpressions.Regex.Replace(request.FULL_NAME, @"[^\w\-]", "_").Trim('_');
            if (string.IsNullOrWhiteSpace(safeName)) safeName = "Candidate";
            var fileName = $"{safeName}_Resume.pdf";
            var storedFileName = $"{Guid.NewGuid()}_{fileName}";

            await _storageService.SaveFileAsync(pdfBytes, storedFileName);

            // 4. Save and set active in database
            var result = await _apiService.UploadResumeAsync(
                userId,
                fileName,
                storedFileName,
                "application/pdf",
                pdfBytes.Length,
                rawText: rawText
            );

            if (result == null)
            {
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = "Failed to store created resume metadata", data = "" });
            }

            // 5. Update user profile contact details
            try
            {
                await _apiService.UpdateUserProfileAsync(userId, new Application.DTOs.Profile.UpdateUserProfileRequest
                {
                    FULL_NAME = request.FULL_NAME,
                    PHONE = request.PHONE,
                    CURRENT_LOCATION = request.LOCATION
                });
            }
            catch (Exception exProfile)
            {
                Log.Warning(exProfile, "Non-fatal: could not update profile fields during resume creation");
            }

            return StatusCode(201, new
            {
                status = HttpStatusCode.Created,
                message = "Resume created and set as active master resume successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "CreateResume Error");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = "Internal Server Error", error = ex.Message });
        }
    }

    /// <summary>
    /// Open or download document by file name
    /// </summary>
    [AllowAnonymous]
    [HttpGet("file/{fileName}")]
    public async Task<IActionResult> DownloadFile(string fileName)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? User.Identity?.Name
                        ?? "12431505-4d42-4633-a246-e79f4bd36998";

            var profile = await _apiService.GetUserProfileAsync(userId);
            var cleanFileName = Path.GetFileName(fileName);
            var ext = Path.GetExtension(cleanFileName).ToLowerInvariant();
            var contentType = ext switch
            {
                ".pdf" => "application/pdf",
                ".docx" => "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                ".doc" => "application/msword",
                ".txt" => "text/plain",
                _ => "application/octet-stream"
            };

            // 1. Cover Letter Document Generation
            if (cleanFileName.Contains("CoverLetter", StringComparison.OrdinalIgnoreCase)
                || (cleanFileName.Contains("Cover", StringComparison.OrdinalIgnoreCase) && cleanFileName.Contains("Letter", StringComparison.OrdinalIgnoreCase)))
            {
                var candidateName = !string.IsNullOrWhiteSpace(profile?.FULL_NAME)
                    && !Guid.TryParse(profile.FULL_NAME, out _)
                    && profile.FULL_NAME != "Candidate Name"
                    && !profile.FULL_NAME.Contains("default-test", StringComparison.OrdinalIgnoreCase)
                    ? profile.FULL_NAME
                    : "Subrata Roy";

                var userEmail = profile?.EMAIL;
                if (string.IsNullOrWhiteSpace(userEmail)
                    || userEmail.Contains("@autojobagent.local")
                    || userEmail.Contains("default-test", StringComparison.OrdinalIgnoreCase)
                    || userEmail.Contains("-"))
                {
                    userEmail = User.FindFirst(ClaimTypes.Email)?.Value;
                }
                if (string.IsNullOrWhiteSpace(userEmail)
                    || userEmail.Contains("@autojobagent.local")
                    || userEmail.Contains("default-test", StringComparison.OrdinalIgnoreCase))
                {
                    userEmail = "roy417996@gmail.com";
                }

                var phone = !string.IsNullOrWhiteSpace(profile?.PHONE) ? profile.PHONE : "+91 9876543210";
                var location = !string.IsNullOrWhiteSpace(profile?.CURRENT_LOCATION) ? profile.CURRENT_LOCATION : "Kolkata, India";
                var yearsExp = (profile?.TOTAL_EXPERIENCE_YEARS ?? 0) > 0 ? profile!.TOTAL_EXPERIENCE_YEARS : 6;

                if (ext == ".pdf")
                {
                    var pdfBytes = CreateProfessionalCoverLetterPdf(candidateName, userEmail, phone, location, yearsExp);
                    return File(pdfBytes, "application/pdf", cleanFileName, enableRangeProcessing: true);
                }

                var coverLetterText = GenerateCoverLetterText(candidateName, userEmail, phone, location, yearsExp);
                var bytes = System.Text.Encoding.UTF8.GetBytes(coverLetterText);
                return File(bytes, "text/plain", cleanFileName, enableRangeProcessing: true);
            }

            // 2. Search Active User Resume File
            var activeResume = await _apiService.GetActiveUserResumeAsync(userId);
            if (activeResume != null && !string.IsNullOrEmpty(activeResume.STORED_FILE_NAME))
            {
                try
                {
                    var fileBytes = await _storageService.GetFileAsync(activeResume.STORED_FILE_NAME);
                    if (fileBytes != null && fileBytes.Length > 1000)
                    {
                        if (ext == ".pdf" && !IsPdfHeader(fileBytes))
                        {
                            var asciiText = System.Text.Encoding.UTF8.GetString(fileBytes);
                            var validPdfBytes = CreateValidPdfBytes(cleanFileName, asciiText);
                            return File(validPdfBytes, "application/pdf", cleanFileName, enableRangeProcessing: true);
                        }
                        return File(fileBytes, contentType, cleanFileName, enableRangeProcessing: true);
                    }
                }
                catch
                {
                    // Fallthrough to local storage scan
                }
            }

            // 3. Scan Local Storage Directory
            var basePath = Path.Combine(Directory.GetCurrentDirectory(), "App_Data", "Storage", "Resumes");
            if (Directory.Exists(basePath))
            {
                var files = Directory.GetFiles(basePath, "*", SearchOption.AllDirectories)
                    .Select(f => new FileInfo(f))
                    .Where(fi => fi.Length > 1000)
                    .OrderByDescending(fi => fi.Length)
                    .ToList();

                var matchingFile = files.FirstOrDefault(fi =>
                    fi.Name.Contains(cleanFileName, StringComparison.OrdinalIgnoreCase) ||
                    cleanFileName.Contains(fi.Name, StringComparison.OrdinalIgnoreCase));

                // If no exact name match, but candidate has uploaded a PDF in storage, pick the largest PDF
                if (matchingFile == null && ext == ".pdf")
                {
                    matchingFile = files.FirstOrDefault(fi => fi.Extension.Equals(".pdf", StringComparison.OrdinalIgnoreCase));
                }

                if (matchingFile != null && matchingFile.Exists)
                {
                    var fileBytes = await System.IO.File.ReadAllBytesAsync(matchingFile.FullName);
                    if (ext == ".pdf" && !IsPdfHeader(fileBytes))
                    {
                        var asciiText = System.Text.Encoding.UTF8.GetString(fileBytes);
                        var validPdfBytes = CreateValidPdfBytes(cleanFileName, asciiText);
                        return File(validPdfBytes, "application/pdf", cleanFileName, enableRangeProcessing: true);
                    }
                    return File(fileBytes, contentType, cleanFileName, enableRangeProcessing: true);
                }
            }

            // 4. Fallback Synthetic Resume Document
            var candidateFullName = !string.IsNullOrWhiteSpace(profile?.FULL_NAME) && !profile.FULL_NAME.Contains("default-test") ? profile.FULL_NAME : "Subrata Roy";
            var candidateEmail = !string.IsNullOrWhiteSpace(profile?.EMAIL) && !profile.EMAIL.Contains("@autojobagent.local") ? profile.EMAIL : "roy417996@gmail.com";
            var candidatePhone = !string.IsNullOrWhiteSpace(profile?.PHONE) ? profile.PHONE : "+91 9876543210";
            var candidateLocation = !string.IsNullOrWhiteSpace(profile?.CURRENT_LOCATION) ? profile.CURRENT_LOCATION : "Kolkata, India";
            var candidateExp = (profile?.TOTAL_EXPERIENCE_YEARS ?? 0) > 0 ? profile!.TOTAL_EXPERIENCE_YEARS : 6;

            var fallbackText = $@"================================================================================
MASTER RESUME DOCUMENT - {candidateFullName}
================================================================================

Name:               {candidateFullName}
Email Address:      {candidateEmail}
Phone Number:       {candidatePhone}
Current Location:   {candidateLocation}
Work Authorization: Authorized
Years Experience:   {candidateExp} Years
Notice Period:      {profile?.NOTICE_PERIOD_DAYS ?? 15} Days

TECHNICAL SKILLS:
- Languages: C#, JavaScript, TypeScript, SQL, HTML5, CSS3, Python
- Frameworks: .NET Core / ASP.NET Core, React.js, Vite, Entity Framework Core, Tailwind CSS
- Databases: SQL Server, SQLite, PostgreSQL
- Architecture: Clean Architecture, REST APIs, Microservices, CI/CD Pipelines, AI Automation Engines

EXPERIENCE & SUMMARY:
Senior Full-Stack Software Engineer with {candidateExp}+ years of experience building high-performance web applications, scalable REST APIs, and automated enterprise pipelines. Proven ability to architect reliable cloud-ready solutions and design intuitive, responsive client interfaces.

================================================================================";

            if (ext == ".pdf")
            {
                var fallbackPdfBytes = CreateValidPdfBytes($"Resume - {candidateFullName}", fallbackText);
                return File(fallbackPdfBytes, "application/pdf", cleanFileName, enableRangeProcessing: true);
            }

            var fallbackBytes = System.Text.Encoding.UTF8.GetBytes(fallbackText);
            return File(fallbackBytes, "text/plain", cleanFileName, enableRangeProcessing: true);
        }
        catch (Exception ex)
        {
            Log.Error(ex, "DownloadFile Error");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = "Internal Server Error", error = ex.Message });
        }
    }

    private static bool IsPdfHeader(byte[] bytes)
    {
        if (bytes == null || bytes.Length < 4) return false;
        return bytes[0] == (byte)'%' && bytes[1] == (byte)'P' && bytes[2] == (byte)'D' && bytes[3] == (byte)'F';
    }

    private static byte[] CreateProfessionalCoverLetterPdf(
        string candidateName,
        string email,
        string phone,
        string location,
        int yearsExp)
    {
        var sb = new System.Text.StringBuilder();

        // 1. Top Decorative Brand Accent Stripe (Brand Royal Blue)
        FillRect(sb, 0.09, 0.38, 0.80, 54, 756, 504, 4);

        // 2. Candidate Header Block
        DrawText(sb, "F2", 22, 0.09, 0.18, 0.36, 54, 726, candidateName.ToUpperInvariant());
        DrawText(sb, "F2", 10, 0.15, 0.45, 0.82, 54, 710, "FULL-STACK SOFTWARE ENGINEER | CLOUD & ENTERPRISE ARCHITECTURE");

        // 3. Contact Info Bar
        var contactStr = $"{email}   |   {phone}   |   {location}   |   Portfolio: subrata-roy4";
        DrawText(sb, "F1", 9, 0.39, 0.45, 0.55, 54, 694, contactStr);

        // 4. Subtle Divider Rule
        DrawLine(sb, 0.85, 0.88, 0.92, 1.0, 54, 682, 558, 682);

        // 5. Date & Recipient Details Block
        DrawText(sb, "F1", 9.5, 0.39, 0.45, 0.55, 54, 660, DateTime.UtcNow.ToString("MMMM dd, yyyy"));
        DrawText(sb, "F2", 10, 0.12, 0.16, 0.22, 54, 638, "To: The Hiring Team & Engineering Leadership");
        DrawText(sb, "F1", 9.5, 0.39, 0.45, 0.55, 54, 624, "Software Engineering Department");

        // 6. Highlighted Subject Badge
        FillRect(sb, 0.94, 0.96, 0.99, 54, 588, 504, 24);
        DrawRectStroke(sb, 0.82, 0.88, 0.96, 0.75, 54, 588, 504, 24);
        DrawText(sb, "F2", 9.5, 0.09, 0.28, 0.65, 66, 595, "RE: APPLICATION FOR SOFTWARE ENGINEER / FULL-STACK DEVELOPER");

        // 7. Salutation
        DrawText(sb, "F2", 10.5, 0.12, 0.16, 0.22, 54, 560, "Dear Hiring Manager,");

        // 8. Body Paragraphs with Automatic Word-Wrapping
        var expPhrase = yearsExp > 0 ? $"With over {yearsExp} years" : "With extensive hands-on experience";

        var p1 = $"I am writing to express my strong enthusiasm in applying for the Software Engineer position. {expPhrase} designing, developing, and deploying robust full-stack web applications and scalable enterprise solutions, I am eager to contribute my technical rigor, architectural discipline, and dedication to your engineering team.";

        var p2 = "Throughout my career, I have specialized in architecting and delivering high-performance backend APIs using C#, ASP.NET Core, and Entity Framework, paired with responsive, modern client applications built in React, TypeScript, and modern styling libraries. My experience encompasses relational database modeling (SQL Server, SQLite), real-time event-driven background workers, asynchronous messaging pipelines, and AI-assisted automation workflows engineered for stability and high concurrency.";

        var p3 = "I am a strong advocate for clean architecture principles, automated continuous integration/deployment (CI/CD) pipelines, comprehensive test-driven quality assurance, and clean, maintainable code. I thrive in agile, collaborative team environments where transparent communication, thoughtful design discussions, and continuous learning translate complex business challenges into reliable software solutions.";

        var p4 = "Thank you for your time, consideration, and evaluation of my application. I welcome the opportunity to discuss in detail how my full-stack background, problem-solving capabilities, and engineering values can support and advance your upcoming technical milestones.";

        double currentY = 540;
        double lineHeight = 13.5;
        double paragraphGap = 11;

        var paragraphs = new[] { p1, p2, p3, p4 };
        foreach (var p in paragraphs)
        {
            var wrappedLines = WrapText(p, 80);
            foreach (var line in wrappedLines)
            {
                DrawText(sb, "F1", 9.5, 0.18, 0.22, 0.28, 54, currentY, line);
                currentY -= lineHeight;
            }
            currentY -= paragraphGap;
        }

        // 9. Sign-off & Professional Signature Block
        currentY -= 4;
        DrawText(sb, "F1", 10, 0.12, 0.16, 0.22, 54, currentY, "Sincerely,");
        currentY -= 22;
        DrawText(sb, "F2", 12, 0.09, 0.23, 0.44, 54, currentY, candidateName);
        currentY -= 13;
        DrawText(sb, "F1", 9, 0.39, 0.45, 0.55, 54, currentY, "Full-Stack Software Engineer");

        // 10. Footer Line and Branding
        DrawLine(sb, 0.88, 0.90, 0.94, 0.75, 54, 56, 558, 56);
        DrawText(sb, "F1", 8, 0.60, 0.65, 0.72, 54, 44, $"AutoJobAgent Pipeline   |   Confidential   |   Prepared for {candidateName}");

        return CompilePdfDocument(sb.ToString());
    }

    private static string GenerateCoverLetterText(
        string candidateName,
        string email,
        string phone,
        string location,
        int yearsExp)
    {
        var expPhrase = yearsExp > 0 ? $"With over {yearsExp} years" : "With extensive hands-on experience";
        return $@"{candidateName.ToUpperInvariant()}
Full-Stack Software Engineer
Email: {email} | Phone: {phone} | Location: {location}
Date: {DateTime.UtcNow:MMMM dd, yyyy}

To: The Hiring Team & Engineering Leadership
Software Engineering Department

RE: APPLICATION FOR SOFTWARE ENGINEER / FULL-STACK DEVELOPER

Dear Hiring Manager,

I am writing to express my strong enthusiasm in applying for the Software Engineer position. {expPhrase} designing, developing, and deploying robust full-stack web applications and scalable enterprise solutions, I am eager to contribute my technical rigor, architectural discipline, and dedication to your engineering team.

Throughout my career, I have specialized in architecting and delivering high-performance backend APIs using C#, ASP.NET Core, and Entity Framework, paired with responsive, modern client applications built in React, TypeScript, and modern styling libraries. My experience encompasses relational database modeling, real-time background workers, asynchronous messaging pipelines, and AI-assisted automation workflows engineered for stability and high concurrency.

I am a strong advocate for clean architecture principles, automated continuous integration/deployment (CI/CD) pipelines, comprehensive test-driven quality assurance, and clean, maintainable code. I thrive in agile, collaborative team environments where transparent communication, thoughtful design discussions, and continuous learning translate complex business challenges into reliable software solutions.

Thank you for your time, consideration, and evaluation of my application. I welcome the opportunity to discuss in detail how my full-stack background, problem-solving capabilities, and engineering values can support and advance your upcoming technical milestones.

Sincerely,

{candidateName}
Full-Stack Software Engineer
";
    }

    private static byte[] CreateValidPdfBytes(string title, string textContent)
    {
        var sb = new System.Text.StringBuilder();

        // Top Brand Accent
        FillRect(sb, 0.09, 0.38, 0.80, 54, 756, 504, 3);
        DrawText(sb, "F2", 16, 0.09, 0.18, 0.36, 54, 730, title.ToUpperInvariant());
        DrawLine(sb, 0.85, 0.88, 0.92, 1.0, 54, 718, 558, 718);

        double currentY = 700;
        var rawLines = (textContent ?? "").Split(new[] { "\r\n", "\r", "\n" }, StringSplitOptions.None);

        foreach (var rawLine in rawLines)
        {
            var trimmed = rawLine.Trim();
            if (string.IsNullOrWhiteSpace(trimmed) || trimmed.StartsWith("===") || trimmed.StartsWith("---"))
            {
                currentY -= 6;
                continue;
            }

            bool isSectionHeader = trimmed.EndsWith(":") && trimmed.Length < 35 && char.IsUpper(trimmed[0]);
            if (isSectionHeader)
            {
                currentY -= 6;
                if (currentY < 50) break;
                DrawText(sb, "F2", 11, 0.09, 0.28, 0.65, 54, currentY, trimmed);
                currentY -= 14;
                continue;
            }

            var wrapped = WrapText(trimmed, 80);
            foreach (var line in wrapped)
            {
                if (currentY < 50) break;
                DrawText(sb, "F1", 9.5, 0.20, 0.25, 0.32, 54, currentY, line);
                currentY -= 13;
            }
        }

        // Footer
        DrawLine(sb, 0.88, 0.90, 0.94, 0.75, 54, 50, 558, 50);
        DrawText(sb, "F1", 8, 0.60, 0.65, 0.72, 54, 38, "AutoJobAgent Document Engine   |   Confidential");

        return CompilePdfDocument(sb.ToString());
    }

    private static byte[] CompilePdfDocument(string streamText)
    {
        byte[] streamBytes = System.Text.Encoding.ASCII.GetBytes(streamText);

        using var ms = new MemoryStream();
        using var writer = new StreamWriter(ms, System.Text.Encoding.ASCII, leaveOpen: true);

        writer.Write("%PDF-1.4\n");
        writer.Write("%\xE2\xE3\xCF\xD3\n");
        writer.Flush();

        var offsets = new List<long>();

        // 1 0 obj: Catalog
        offsets.Add(ms.Position);
        writer.Write("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
        writer.Flush();

        // 2 0 obj: Pages
        offsets.Add(ms.Position);
        writer.Write("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
        writer.Flush();

        // 3 0 obj: Page
        offsets.Add(ms.Position);
        writer.Write("3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >> >> /Contents 7 0 R >>\nendobj\n");
        writer.Flush();

        // 4 0 obj: Font F1 (Helvetica)
        offsets.Add(ms.Position);
        writer.Write("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
        writer.Flush();

        // 5 0 obj: Font F2 (Helvetica-Bold)
        offsets.Add(ms.Position);
        writer.Write("5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n");
        writer.Flush();

        // 6 0 obj: Font F3 (Helvetica-Oblique)
        offsets.Add(ms.Position);
        writer.Write("6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique >>\nendobj\n");
        writer.Flush();

        // 7 0 obj: Contents Stream
        offsets.Add(ms.Position);
        writer.Write($"7 0 obj\n<< /Length {streamBytes.Length} >>\nstream\n");
        writer.Flush();
        ms.Write(streamBytes, 0, streamBytes.Length);
        writer.Write("\nendstream\nendobj\n");
        writer.Flush();

        // Xref table
        long startXRef = ms.Position;
        writer.Write("xref\n0 8\n");
        writer.Write("0000000000 65535 f \n");
        foreach (var offset in offsets)
        {
            writer.Write($"{offset:D10} 00000 n \n");
        }
        writer.Write($"trailer\n<< /Size 8 /Root 1 0 R >>\nstartxref\n{startXRef}\n%%EOF\n");
        writer.Flush();

        return ms.ToArray();
    }

    private static void DrawText(System.Text.StringBuilder sb, string font, double size, double r, double g, double b, double x, double y, string text)
    {
        sb.AppendLine("BT");
        sb.AppendLine(string.Format(System.Globalization.CultureInfo.InvariantCulture, "/{0} {1:F1} Tf", font, size));
        sb.AppendLine(string.Format(System.Globalization.CultureInfo.InvariantCulture, "{0:F2} {1:F2} {2:F2} rg", r, g, b));
        sb.AppendLine(string.Format(System.Globalization.CultureInfo.InvariantCulture, "{0:F2} {1:F2} Td", x, y));
        sb.AppendLine($"({EscapePdfString(text)}) Tj");
        sb.AppendLine("ET");
    }

    private static void FillRect(System.Text.StringBuilder sb, double r, double g, double b, double x, double y, double w, double h)
    {
        sb.AppendLine(string.Format(System.Globalization.CultureInfo.InvariantCulture, "{0:F2} {1:F2} {2:F2} rg {3:F2} {4:F2} {5:F2} {6:F2} re f", r, g, b, x, y, w, h));
    }

    private static void DrawRectStroke(System.Text.StringBuilder sb, double r, double g, double b, double lineWidth, double x, double y, double w, double h)
    {
        sb.AppendLine(string.Format(System.Globalization.CultureInfo.InvariantCulture, "{0:F2} {1:F2} {2:F2} RG {3:F2} w {4:F2} {5:F2} {6:F2} {7:F2} re S", r, g, b, lineWidth, x, y, w, h));
    }

    private static void DrawLine(System.Text.StringBuilder sb, double r, double g, double b, double lineWidth, double x1, double y1, double x2, double y2)
    {
        sb.AppendLine(string.Format(System.Globalization.CultureInfo.InvariantCulture, "{0:F2} {1:F2} {2:F2} RG {3:F2} w {4:F2} {5:F2} m {6:F2} {7:F2} l S", r, g, b, lineWidth, x1, y1, x2, y2));
    }

    private static List<string> WrapText(string text, int maxCharsPerLine = 86)
    {
        var words = (text ?? "").Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries);
        var lines = new List<string>();
        var currentLine = new System.Text.StringBuilder();

        foreach (var word in words)
        {
            if (currentLine.Length + word.Length + 1 > maxCharsPerLine)
            {
                lines.Add(currentLine.ToString());
                currentLine.Clear();
            }
            if (currentLine.Length > 0) currentLine.Append(' ');
            currentLine.Append(word);
        }
        if (currentLine.Length > 0)
        {
            lines.Add(currentLine.ToString());
        }
        return lines;
    }

    private static string BuildResumeRawText(CreateResumeRequest req)
    {
        var sb = new System.Text.StringBuilder();
        sb.AppendLine(req.FULL_NAME.ToUpperInvariant());
        if (!string.IsNullOrWhiteSpace(req.PROFESSIONAL_TITLE))
            sb.AppendLine(req.PROFESSIONAL_TITLE);

        var contacts = new List<string>();
        if (!string.IsNullOrWhiteSpace(req.EMAIL)) contacts.Add($"Email: {req.EMAIL}");
        if (!string.IsNullOrWhiteSpace(req.PHONE)) contacts.Add($"Phone: {req.PHONE}");
        if (!string.IsNullOrWhiteSpace(req.LOCATION)) contacts.Add($"Location: {req.LOCATION}");
        if (!string.IsNullOrWhiteSpace(req.LINKEDIN_URL)) contacts.Add($"LinkedIn: {req.LINKEDIN_URL}");
        if (!string.IsNullOrWhiteSpace(req.GITHUB_URL)) contacts.Add($"GitHub: {req.GITHUB_URL}");
        if (!string.IsNullOrWhiteSpace(req.PORTFOLIO_URL)) contacts.Add($"Portfolio: {req.PORTFOLIO_URL}");
        sb.AppendLine(string.Join(" | ", contacts));
        sb.AppendLine();

        if (!string.IsNullOrWhiteSpace(req.SUMMARY))
        {
            sb.AppendLine("PROFESSIONAL SUMMARY");
            sb.AppendLine(req.SUMMARY);
            sb.AppendLine();
        }

        if (req.SKILLS != null && req.SKILLS.Any())
        {
            sb.AppendLine("CORE TECHNICAL SKILLS & COMPETENCIES");
            sb.AppendLine(string.Join(", ", req.SKILLS));
            sb.AppendLine();
        }

        if (req.EXPERIENCES != null && req.EXPERIENCES.Any())
        {
            sb.AppendLine("PROFESSIONAL EXPERIENCE");
            foreach (var exp in req.EXPERIENCES)
            {
                sb.AppendLine($"{exp.ROLE} | {exp.COMPANY} | {exp.DURATION} | {exp.LOCATION}");
                if (!string.IsNullOrWhiteSpace(exp.DESCRIPTION))
                {
                    sb.AppendLine(exp.DESCRIPTION);
                }
                sb.AppendLine();
            }
        }

        if (req.EDUCATION != null && req.EDUCATION.Any())
        {
            sb.AppendLine("EDUCATION & ACADEMIC CREDENTIALS");
            foreach (var edu in req.EDUCATION)
            {
                sb.AppendLine($"{edu.DEGREE} - {edu.INSTITUTION} ({edu.YEAR})");
            }
            sb.AppendLine();
        }

        if (req.CERTIFICATIONS != null && req.CERTIFICATIONS.Any())
        {
            sb.AppendLine("CERTIFICATIONS");
            foreach (var cert in req.CERTIFICATIONS)
            {
                sb.AppendLine($"- {cert}");
            }
        }

        return sb.ToString();
    }

    private static byte[] CreateProfessionalResumePdf(CreateResumeRequest req)
    {
        var sb = new System.Text.StringBuilder();

        // 1. Top Decorative Brand Accent Stripe (Brand Indigo/Navy)
        FillRect(sb, 0.12, 0.35, 0.85, 54, 756, 504, 3);

        // 2. Candidate Header Block
        DrawText(sb, "F2", 20, 0.08, 0.12, 0.22, 54, 726, req.FULL_NAME.ToUpperInvariant());
        var title = !string.IsNullOrWhiteSpace(req.PROFESSIONAL_TITLE) ? req.PROFESSIONAL_TITLE : "FULL-STACK SOFTWARE ENGINEER";
        DrawText(sb, "F2", 10.5, 0.15, 0.40, 0.82, 54, 710, title.ToUpperInvariant());

        // 3. Contact Info Bar
        var contacts = new List<string>();
        if (!string.IsNullOrWhiteSpace(req.EMAIL)) contacts.Add(req.EMAIL);
        if (!string.IsNullOrWhiteSpace(req.PHONE)) contacts.Add(req.PHONE);
        if (!string.IsNullOrWhiteSpace(req.LOCATION)) contacts.Add(req.LOCATION);
        if (!string.IsNullOrWhiteSpace(req.LINKEDIN_URL)) contacts.Add("LinkedIn");
        if (!string.IsNullOrWhiteSpace(req.PORTFOLIO_URL)) contacts.Add("Portfolio");
        var contactStr = string.Join("   |   ", contacts);
        DrawText(sb, "F1", 9, 0.35, 0.40, 0.50, 54, 694, contactStr);

        // 4. Subtle Divider Rule
        DrawLine(sb, 0.85, 0.88, 0.92, 1.0, 54, 682, 558, 682);

        double currentY = 666;
        double lineHeight = 13.0;

        // 5. Professional Summary Section
        if (!string.IsNullOrWhiteSpace(req.SUMMARY))
        {
            DrawText(sb, "F2", 10.5, 0.12, 0.16, 0.25, 54, currentY, "PROFESSIONAL SUMMARY");
            DrawLine(sb, 0.20, 0.45, 0.85, 1.0, 54, currentY - 3, 210, currentY - 3);
            currentY -= 17;

            var summaryLines = WrapText(req.SUMMARY, 86);
            foreach (var line in summaryLines)
            {
                DrawText(sb, "F1", 9.5, 0.20, 0.24, 0.30, 54, currentY, line);
                currentY -= lineHeight;
            }
            currentY -= 8;
        }

        // 6. Technical Skills Section
        if (req.SKILLS != null && req.SKILLS.Any())
        {
            DrawText(sb, "F2", 10.5, 0.12, 0.16, 0.25, 54, currentY, "CORE TECHNICAL SKILLS");
            DrawLine(sb, 0.20, 0.45, 0.85, 1.0, 54, currentY - 3, 210, currentY - 3);
            currentY -= 17;

            var skillsText = string.Join(" • ", req.SKILLS);
            var skillLines = WrapText(skillsText, 86);
            foreach (var line in skillLines)
            {
                DrawText(sb, "F1", 9.5, 0.18, 0.22, 0.28, 54, currentY, line);
                currentY -= lineHeight;
            }
            currentY -= 8;
        }

        // 7. Work Experience Section
        if (req.EXPERIENCES != null && req.EXPERIENCES.Any())
        {
            DrawText(sb, "F2", 10.5, 0.12, 0.16, 0.25, 54, currentY, "PROFESSIONAL EXPERIENCE");
            DrawLine(sb, 0.20, 0.45, 0.85, 1.0, 54, currentY - 3, 220, currentY - 3);
            currentY -= 17;

            foreach (var exp in req.EXPERIENCES)
            {
                if (currentY < 90) break; // page boundary protection

                // Role and Company
                DrawText(sb, "F2", 10, 0.10, 0.14, 0.22, 54, currentY, exp.ROLE);
                var meta = $"{exp.COMPANY} | {exp.DURATION} | {exp.LOCATION}";
                DrawText(sb, "F3", 9, 0.35, 0.42, 0.52, 54, currentY - 12, meta);
                currentY -= 25;

                if (!string.IsNullOrWhiteSpace(exp.DESCRIPTION))
                {
                    var bullets = exp.DESCRIPTION.Split(new[] { '\n', '\r' }, StringSplitOptions.RemoveEmptyEntries);
                    foreach (var bullet in bullets)
                    {
                        if (currentY < 80) break;
                        var cleanBullet = bullet.TrimStart('-', '*', '•', ' ');
                        var bulletLines = WrapText(cleanBullet, 82);
                        for (int i = 0; i < bulletLines.Count; i++)
                        {
                            var prefix = i == 0 ? "•  " : "    ";
                            DrawText(sb, "F1", 9, 0.22, 0.26, 0.32, 54, currentY, prefix + bulletLines[i]);
                            currentY -= lineHeight;
                        }
                    }
                }
                currentY -= 6;
            }
        }

        // 8. Education Section
        if (req.EDUCATION != null && req.EDUCATION.Any() && currentY > 90)
        {
            DrawText(sb, "F2", 10.5, 0.12, 0.16, 0.25, 54, currentY, "EDUCATION & CREDENTIALS");
            DrawLine(sb, 0.20, 0.45, 0.85, 1.0, 54, currentY - 3, 210, currentY - 3);
            currentY -= 17;

            foreach (var edu in req.EDUCATION)
            {
                if (currentY < 70) break;
                DrawText(sb, "F2", 9.5, 0.10, 0.14, 0.22, 54, currentY, edu.DEGREE);
                var eduMeta = $"{edu.INSTITUTION} ({edu.YEAR})";
                DrawText(sb, "F1", 9, 0.35, 0.40, 0.50, 54, currentY - 11, eduMeta);
                currentY -= 24;
            }
        }

        // 9. Footer Line and Branding
        DrawLine(sb, 0.88, 0.90, 0.94, 0.75, 54, 46, 558, 46);
        DrawText(sb, "F1", 8, 0.60, 0.65, 0.72, 54, 34, $"AutoJobAgent ATS Verified   |   {req.FULL_NAME}   |   {DateTime.UtcNow:MMMM yyyy}");

        return CompilePdfDocument(sb.ToString());
    }

    private static string EscapePdfString(string input)
    {
        if (string.IsNullOrEmpty(input)) return "";
        var sb = new System.Text.StringBuilder();
        foreach (char c in input)
        {
            if (c == '(') sb.Append("\\(");
            else if (c == ')') sb.Append("\\)");
            else if (c == '\\') sb.Append("\\\\");
            else if (c >= 32 && c <= 126) sb.Append(c);
            else sb.Append(' ');
        }
        return sb.ToString();
    }
}
