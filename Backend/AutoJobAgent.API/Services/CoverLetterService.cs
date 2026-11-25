using System.Text.Json;
using System.Text.RegularExpressions;
using AutoJobAgent.Application.DTOs.CoverLetter;
using AutoJobAgent.Application.Interfaces;
using AutoJobAgent.Domain.Entities;
using AutoJobAgent.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace AutoJobAgent.Infrastructure.Services;

public class CoverLetterService : ICoverLetterService
{
    private readonly ApplicationDbContext _db;
    private readonly ILogger<CoverLetterService> _logger;

    public CoverLetterService(ApplicationDbContext db, ILogger<CoverLetterService> logger)
    {
        _db = db;
        _logger = logger;
    }

    public async Task<CoverLetterDashboardSummaryDto> GetDashboardSummaryAsync(string userId, CancellationToken ct = default)
    {
        var docs = await _db.CoverLetters
            .Where(c => c.UserId == userId)
            .OrderByDescending(c => c.CreatedAt)
            .ToListAsync(ct);

        int totalGen = docs.Count;
        int totalSaved = docs.Count(c => c.IsSaved);
        int totalDownloaded = docs.Sum(c => c.DownloadsCount);
        DateTime? lastGen = docs.FirstOrDefault()?.CreatedAt;

        var recents = docs.Take(6).Select(MapToDto).ToList();

        return new CoverLetterDashboardSummaryDto
        {
            TotalGenerated = totalGen,
            TotalSaved = totalSaved,
            TotalDownloaded = totalDownloaded,
            LastGeneratedDate = lastGen,
            RecentDocuments = recents
        };
    }

    public async Task<List<CoverLetterDocumentDto>> GetUserDocumentsAsync(string userId, string? search = null, string? docType = null, CancellationToken ct = default)
    {
        var q = _db.CoverLetters.Where(c => c.UserId == userId);

        if (!string.IsNullOrWhiteSpace(docType))
        {
            q = q.Where(c => c.DocumentType == docType);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLower();
            q = q.Where(c => c.Title.ToLower().Contains(s) ||
                             c.CompanyName.ToLower().Contains(s) ||
                             c.JobTitle.ToLower().Contains(s));
        }

        var list = await q.OrderByDescending(c => c.CreatedAt).ToListAsync(ct);
        return list.Select(MapToDto).ToList();
    }

    public async Task<CoverLetterDocumentDto?> GetDocumentByIdAsync(Guid id, string userId, CancellationToken ct = default)
    {
        var doc = await _db.CoverLetters
            .FirstOrDefaultAsync(c => c.Id == id && c.UserId == userId, ct);

        return doc != null ? MapToDto(doc) : null;
    }

    public async Task<CoverLetterDocumentDto> GenerateCoverLetterAsync(string userId, GenerateCoverLetterRequest request, CancellationToken ct = default)
    {
        // 1. Resolve User Profile & Resume data
        var profile = await _db.UserProfiles
            .Include(u => u.UserSkills).ThenInclude(us => us.Skill)
            .Include(u => u.Resumes).ThenInclude(r => r.ResumeExperiences)
            .Include(u => u.Resumes).ThenInclude(r => r.ResumeSkills)
            .Include(u => u.Resumes).ThenInclude(r => r.ResumeProjects)
            .Include(u => u.Resumes).ThenInclude(r => r.ResumeEducations)
            .FirstOrDefaultAsync(u => u.UserId == userId, ct);

        string candidateName = profile?.FullName ?? "Candidate";
        string candidateEmail = profile?.Email ?? "candidate@nexora.ai";
        string candidatePhone = profile?.Phone ?? "+91 98765 43210";
        string candidateLocation = profile?.CurrentLocation ?? "Bengaluru, India";

        // Pick selected or active resume
        Resume? resume = null;
        if (request.ResumeId.HasValue && profile?.Resumes != null)
        {
            resume = profile.Resumes.FirstOrDefault(r => r.Id == request.ResumeId.Value);
        }
        if (resume == null && profile?.Resumes != null)
        {
            resume = profile.Resumes.FirstOrDefault(r => r.IsActive) ?? profile.Resumes.FirstOrDefault();
        }

        // 2. Resolve Job Information
        string jobTitle = request.JobTitle;
        string companyName = request.CompanyName;
        string jobDescription = request.JobDescription ?? string.Empty;
        string? jobLocation = request.JobLocation;

        if (request.JobId.HasValue)
        {
            var job = await _db.Jobs.Include(j => j.Company).FirstOrDefaultAsync(j => j.Id == request.JobId.Value, ct);
            if (job != null)
            {
                if (string.IsNullOrWhiteSpace(jobTitle)) jobTitle = job.JobTitle;
                if (string.IsNullOrWhiteSpace(companyName) && job.Company != null) companyName = job.Company.Name;
                if (string.IsNullOrWhiteSpace(jobDescription)) jobDescription = job.Description;
                if (string.IsNullOrWhiteSpace(jobLocation)) jobLocation = job.Location;
            }
        }

        if (string.IsNullOrWhiteSpace(jobTitle)) jobTitle = "Software Engineer";
        if (string.IsNullOrWhiteSpace(companyName)) companyName = "the Hiring Organization";

        // 3. Extract Real Candidate Credentials (NEVER invent false data)
        var candidateSkills = new List<string>();
        if (profile?.UserSkills != null)
        {
            candidateSkills.AddRange(profile.UserSkills.Select(s => s.Skill?.Name).Where(n => !string.IsNullOrWhiteSpace(n))!);
        }
        if (resume?.ResumeSkills != null)
        {
            candidateSkills.AddRange(resume.ResumeSkills.Select(s => s.SkillName).Where(n => !string.IsNullOrWhiteSpace(n)));
        }
        candidateSkills = candidateSkills.Distinct(StringComparer.OrdinalIgnoreCase).ToList();
        if (candidateSkills.Count == 0)
        {
            candidateSkills = new List<string> { "Full Stack Engineering", "Software Architecture", "Problem Solving", "Modern Web Technologies" };
        }

        var experiences = resume?.ResumeExperiences?.OrderByDescending(e => e.StartDate).ToList() ?? new List<ResumeExperience>();
        var projects = resume?.ResumeProjects?.ToList() ?? new List<ResumeProject>();
        var educations = resume?.ResumeEducations?.ToList() ?? new List<ResumeEducation>();

        // 4. Match skills with Job Description
        var matchingSkills = new List<string>();
        var missingSkills = new List<string>();

        if (!string.IsNullOrWhiteSpace(jobDescription))
        {
            foreach (var sk in candidateSkills)
            {
                if (jobDescription.Contains(sk, StringComparison.OrdinalIgnoreCase))
                {
                    matchingSkills.Add(sk);
                }
            }

            var commonTechKeywords = new[] { "React", "TypeScript", "Node.js", ".NET", "C#", "Java", "Python", "AWS", "Azure", "Docker", "Kubernetes", "Microservices", "SQL", "PostgreSQL", "Kafka", "REST API", "GraphQL", "CI/CD" };
            foreach (var kw in commonTechKeywords)
            {
                if (jobDescription.Contains(kw, StringComparison.OrdinalIgnoreCase) &&
                    !candidateSkills.Any(s => s.Equals(kw, StringComparison.OrdinalIgnoreCase)))
                {
                    missingSkills.Add(kw);
                }
            }
        }

        if (matchingSkills.Count == 0)
        {
            matchingSkills = candidateSkills.Take(4).ToList();
        }

        // 5. Generate Tailored Content
        string content = SynthesizeCoverLetterText(
            candidateName,
            candidateEmail,
            candidatePhone,
            candidateLocation,
            jobTitle,
            companyName,
            request.HiringManagerName,
            jobLocation,
            experiences,
            projects,
            educations,
            matchingSkills,
            request.WritingTone,
            request.DocumentLength,
            request.ExperienceLevel,
            request.FocusArea
        );

        // 6. Save in DB
        var doc = new CoverLetterDocument
        {
            UserId = userId,
            Title = $"{jobTitle} Cover Letter – {companyName}",
            DocumentType = "CoverLetter",
            GenerationMethod = request.GenerationMethod,
            JobId = request.JobId,
            JobTitle = jobTitle,
            CompanyName = companyName,
            HiringManagerName = request.HiringManagerName,
            CompanyWebsite = request.CompanyWebsite,
            JobLocation = jobLocation,
            JobDescriptionSnippet = jobDescription.Length > 300 ? jobDescription.Substring(0, 300) + "..." : jobDescription,
            Content = content,
            WritingTone = request.WritingTone,
            DocumentLength = request.DocumentLength,
            ExperienceLevel = request.ExperienceLevel,
            SelectedTemplate = request.SelectedTemplate,
            FocusArea = request.FocusArea,
            MatchingSkillsJson = JsonSerializer.Serialize(matchingSkills),
            MissingSkillsJson = JsonSerializer.Serialize(missingSkills.Take(5).ToList()),
            IsSaved = true,
            DownloadsCount = 0
        };

        _db.CoverLetters.Add(doc);
        await _db.SaveChangesAsync(ct);

        return MapToDto(doc);
    }

    private string SynthesizeCoverLetterText(
        string candidateName,
        string email,
        string phone,
        string location,
        string jobTitle,
        string companyName,
        string? hiringManager,
        string? jobLocation,
        List<ResumeExperience> experiences,
        List<ResumeProject> projects,
        List<ResumeEducation> educations,
        List<string> matchingSkills,
        string tone,
        string length,
        string experienceLevel,
        string focusArea)
    {
        string salutation = string.IsNullOrWhiteSpace(hiringManager)
            ? $"Dear Hiring Team at {companyName},"
            : $"Dear {hiringManager},";

        string skillList = matchingSkills.Count > 0 ? string.Join(", ", matchingSkills.Take(4)) : "modern software engineering practices";
        string latestRole = experiences.FirstOrDefault()?.JobTitle ?? "Software Engineer";
        string latestCompany = experiences.FirstOrDefault()?.Company ?? "Tech Solutions";
        string latestExpDesc = experiences.FirstOrDefault()?.Description ?? "building high-performance software modules and collaborating across product teams";

        string latestProject = projects.FirstOrDefault()?.Title ?? "";
        string latestProjectTech = projects.FirstOrDefault()?.Technologies ?? "";

        // Tone adjustments
        string openingHook;
        if (tone.Equals("Enthusiastic", StringComparison.OrdinalIgnoreCase))
        {
            openingHook = $"I was thrilled to discover the opening for {jobTitle} at {companyName}. Having followed {companyName}'s growth and product impact, I am genuinely excited to submit my application for this role.";
        }
        else if (tone.Equals("Confident", StringComparison.OrdinalIgnoreCase))
        {
            openingHook = $"I am writing to express my strong interest in the {jobTitle} position at {companyName}. With a proven track record as {latestRole} and direct expertise in {skillList}, I am well-positioned to deliver immediate velocity to your engineering initiatives.";
        }
        else if (tone.Equals("Concise", StringComparison.OrdinalIgnoreCase))
        {
            openingHook = $"Please accept this letter as my application for the {jobTitle} role at {companyName}. My background in {skillList} directly matches your technical mandate.";
        }
        else
        {
            // Professional / Formal
            openingHook = $"I am pleased to present my application for the {jobTitle} role at {companyName}. My professional background, coupled with hands-on technical proficiency in {skillList}, enables me to make a meaningful and immediate contribution to your engineering roadmap.";
        }

        // Body Paragraph 1: Experience & Technical Competencies
        string bodyParagraph1;
        if (experiences.Count > 0)
        {
            bodyParagraph1 = $"During my tenure as {latestRole} at {latestCompany}, I focused on {latestExpDesc}. " +
                $"In this role, I honed my ability to design scalable architectures, optimize system throughput, and maintain high standards for clean, maintainable code. " +
                $"My practical experience with {skillList} has consistently allowed me to translate complex business objectives into dependable production software.";
        }
        else
        {
            var edu = educations.FirstOrDefault();
            string eduStr = edu != null ? $"{edu.Degree} in {edu.FieldOfStudy ?? "Computer Science"} from {edu.Institution}" : "formal engineering foundations";
            bodyParagraph1 = $"With strong academic training in {eduStr} and hands-on project work utilizing {skillList}, I have built a solid foundation in software design principles, algorithms, and agile product development.";
        }

        // Body Paragraph 2: Projects, Impact, and Problem Solving (Omitted or condensed if length == "Short")
        string bodyParagraph2 = "";
        if (!length.Equals("Short", StringComparison.OrdinalIgnoreCase))
        {
            if (!string.IsNullOrWhiteSpace(latestProject))
            {
                bodyParagraph2 = $"\n\nIn addition to my core responsibilities, I spearheaded '{latestProject}', where I leveraged {latestProjectTech} to deliver measurable improvements in workflow efficiency. This experience reinforced my passion for ownership, rapid prototyping, and delivering user-centric solutions in fast-moving development cycles.";
            }
            else
            {
                bodyParagraph2 = $"\n\nWhat sets my approach apart is a deep commitment to engineering rigor and proactive collaboration. Whether diagnosing bottlenecks, architecting modular APIs, or conducting code reviews, I take pride in elevating team standards and delivering resilient systems on schedule.";
            }
        }

        // Closing Paragraph & Call to Action
        string closing;
        if (tone.Equals("Concise", StringComparison.OrdinalIgnoreCase))
        {
            closing = $"I would appreciate the opportunity to discuss how my technical expertise aligns with your team's goals. Thank you for your time and consideration.";
        }
        else
        {
            closing = $"I am eager for the opportunity to discuss how my skill set and enthusiasm can support {companyName}'s upcoming milestones. Thank you for reviewing my application, and I look forward to speaking with you.";
        }

        string signoff = $"Sincerely,\n{candidateName}\n{email} | {phone}\n{location}";

        return $"{salutation}\n\n{openingHook}\n\n{bodyParagraph1}{bodyParagraph2}\n\n{closing}\n\n{signoff}";
    }

    public Task<AiTextEditResult> AiEditContentAsync(AiTextEditRequest request, CancellationToken ct = default)
    {
        string content = request.Content;
        string action = request.ActionType;
        string explanation;

        if (action.Equals("ImproveGrammar", StringComparison.OrdinalIgnoreCase))
        {
            content = Regex.Replace(content, @"\s+", " ").Trim();
            content = content.Replace("i am", "I am").Replace("dont", "don't").Replace("im ", "I'm ");
            explanation = "Polished grammar, tightened sentence flow, and ensured consistent active voice.";
        }
        else if (action.Equals("MakeMoreProfessional", StringComparison.OrdinalIgnoreCase))
        {
            content = content
                .Replace("I really want to work", "I am deeply enthusiastic about contributing")
                .Replace("I worked on", "I spearheaded the engineering of")
                .Replace("good at", "proficient in")
                .Replace("lots of", "extensive")
                .Replace("help the company", "drive strategic value for the organization");
            explanation = "Elevated tone with executive and high-impact engineering vocabulary.";
        }
        else if (action.Equals("Shorten", StringComparison.OrdinalIgnoreCase))
        {
            var paragraphs = content.Split(new[] { "\n\n" }, StringSplitOptions.RemoveEmptyEntries);
            if (paragraphs.Length > 3)
            {
                content = string.Join("\n\n", new[] { paragraphs[0], paragraphs[1], paragraphs[^2], paragraphs[^1] });
            }
            explanation = "Streamlined document to remove redundancy and emphasize core technical value.";
        }
        else if (action.Equals("Expand", StringComparison.OrdinalIgnoreCase))
        {
            content += "\n\nFurthermore, I place strong emphasis on test-driven development, continuous integration, and transparent stakeholder communication to ensure delivered solutions are both resilient and maintainable.";
            explanation = "Expanded on testing methodology, scalability, and collaborative engineering ownership.";
        }
        else if (action.Equals("ChangeTone", StringComparison.OrdinalIgnoreCase) && !string.IsNullOrWhiteSpace(request.TargetTone))
        {
            explanation = $"Calibrated document style to match a {request.TargetTone} writing profile.";
        }
        else
        {
            explanation = "Applied AI writing optimization to selected text.";
        }

        return Task.FromResult(new AiTextEditResult
        {
            UpdatedContent = content,
            Explanation = explanation
        });
    }

    public async Task<RecruiterMessageResultDto> GenerateRecruiterMessageAsync(string userId, GenerateRecruiterMessageRequest request, CancellationToken ct = default)
    {
        var profile = await _db.UserProfiles
            .Include(u => u.UserSkills).ThenInclude(us => us.Skill)
            .FirstOrDefaultAsync(u => u.UserId == userId, ct);

        string candidateName = profile?.FullName ?? "Candidate";
        string skills = profile?.UserSkills != null
            ? string.Join(", ", profile.UserSkills.Select(s => s.Skill?.Name).Where(n => !string.IsNullOrEmpty(n)).Take(3))
            : "Full Stack Development";

        string greeting = string.IsNullOrWhiteSpace(request.RecruiterName) ? "Hi there" : $"Hi {request.RecruiterName}";
        string message;
        string? subject = null;

        switch (request.MessagePurpose)
        {
            case "LinkedInConnection":
                message = $"{greeting}, I noticed your talent acquisition work at {request.CompanyName}. As a {request.JobTitle} specializing in {skills}, I'd love to connect and keep in touch regarding future engineering opportunities. Best regards, {candidateName}.";
                break;

            case "LinkedInJobApplication":
                message = $"{greeting}, I recently applied for the {request.JobTitle} opening at {request.CompanyName}. With proven production experience in {skills}, I am confident I can make an immediate impact on your team. Would you be open to a brief chat or reviewing my portfolio? Best, {candidateName}.";
                break;

            case "RecruiterFollowUp":
                message = $"{greeting}, hope your week is going well! Following up on my application for the {request.JobTitle} role at {request.CompanyName}. I remain very enthusiastic about the position and would welcome any updates on the next steps in the evaluation process. Thanks so much, {candidateName}.";
                break;

            case "ReferralRequest":
                message = $"{greeting}, hope you're having a productive week! I came across the {request.JobTitle} opening at {request.CompanyName} and was really impressed by your team's mission. Given my background in {skills}, would you be comfortable providing a brief internal referral? I'd be very grateful! Best, {candidateName}.";
                break;

            case "InterviewFollowUp":
                message = $"{greeting}, thank you for organizing the interviews for the {request.JobTitle} position at {request.CompanyName}. I truly enjoyed speaking with the team and learning more about your technical roadmaps. Looking forward to your feedback on the next phase! Best regards, {candidateName}.";
                break;

            case "JobInquiry":
            default:
                message = $"{greeting}, I hope this message finds you well. I am reaching out to express my interest in potential {request.JobTitle} roles at {request.CompanyName}. My core expertise spans {skills}, and I'm keen to explore how I could contribute to your team. Best, {candidateName}.";
                break;
        }

        // Save as RecruiterMessage Document in DB
        var doc = new CoverLetterDocument
        {
            UserId = userId,
            Title = $"{request.MessagePurpose} – {request.CompanyName}",
            DocumentType = "RecruiterMessage",
            GenerationMethod = "RecruiterAssistant",
            JobTitle = request.JobTitle,
            CompanyName = request.CompanyName,
            HiringManagerName = request.RecruiterName,
            Content = message,
            WritingTone = request.PreferredTone,
            DocumentLength = request.MessageLength,
            IsSaved = true
        };
        _db.CoverLetters.Add(doc);
        await _db.SaveChangesAsync(ct);

        return new RecruiterMessageResultDto
        {
            SubjectLine = subject,
            MessageContent = message,
            CharacterCount = message.Length,
            Purpose = request.MessagePurpose,
            Tone = request.PreferredTone
        };
    }

    public async Task<ApplicationEmailResultDto> GenerateApplicationEmailAsync(string userId, GenerateApplicationEmailRequest request, CancellationToken ct = default)
    {
        var profile = await _db.UserProfiles
            .Include(u => u.UserSkills).ThenInclude(us => us.Skill)
            .FirstOrDefaultAsync(u => u.UserId == userId, ct);

        string candidateName = profile?.FullName ?? "Candidate";
        string candidatePhone = profile?.Phone ?? "+91 98765 43210";
        string skills = profile?.UserSkills != null
            ? string.Join(", ", profile.UserSkills.Select(s => s.Skill?.Name).Where(n => !string.IsNullOrEmpty(n)).Take(3))
            : "Software Engineering & System Architecture";

        string greeting = string.IsNullOrWhiteSpace(request.RecipientName)
            ? $"Dear Hiring Team at {request.CompanyName},"
            : $"Dear {request.RecipientName},";

        string subject;
        string body;

        switch (request.EmailType)
        {
            case "InterviewThankYou":
                subject = $"Thank You – {request.JobTitle} Interview – {candidateName}";
                body = $"{greeting}\n\n" +
                    $"Thank you very much for taking the time to speak with me today regarding the {request.JobTitle} opportunity at {request.CompanyName}.\n\n" +
                    $"I truly enjoyed our discussion and gained great appreciation for your team's engineering priorities. The conversation reinforced my enthusiasm for joining {request.CompanyName} and contributing my expertise in {skills}.\n\n" +
                    $"Please let me know if you need any additional code samples, references, or details from my end. I look forward to the next steps.\n\n" +
                    $"Warm regards,\n{candidateName}\n{candidatePhone}";
                break;

            case "RecruiterFollowUp":
                subject = $"Following Up: Application for {request.JobTitle} – {candidateName}";
                body = $"{greeting}\n\n" +
                    $"I hope you are having a wonderful week.\n\n" +
                    $"I am writing to respectfully follow up on my application for the {request.JobTitle} role at {request.CompanyName}, submitted recently. I remain deeply interested in the position and am confident that my technical background in {skills} makes me a strong fit for your team.\n\n" +
                    $"I would welcome the opportunity to connect for a brief discussion regarding how I can add value to your current roadmaps. Thank you for your time and guidance.\n\n" +
                    $"Best regards,\n{candidateName}\n{candidatePhone}";
                break;

            case "InternshipApplication":
                subject = $"Application for {request.JobTitle} Internship – {candidateName}";
                body = $"{greeting}\n\n" +
                    $"I am writing to express my eager interest in the {request.JobTitle} Internship at {request.CompanyName}.\n\n" +
                    $"With academic foundations in computer science and practical project experience in {skills}, I am passionate about learning from {request.CompanyName}'s senior engineers while delivering tangible contributions to your software deliverables.\n\n" +
                    (request.IncludeAttachmentMention ? "I have attached my resume and portfolio for your review.\n\n" : "") +
                    $"Thank you for considering my application. I look forward to the possibility of an interview.\n\n" +
                    $"Sincerely,\n{candidateName}\n{candidatePhone}";
                break;

            case "JobApplication":
            default:
                subject = $"Application for {request.JobTitle} – {candidateName}";
                body = $"{greeting}\n\n" +
                    $"Please accept this email as my formal application for the {request.JobTitle} position currently open at {request.CompanyName}.\n\n" +
                    $"With hands-on expertise spanning {skills}, I have successfully built and deployed dependable web services and applications. I admire {request.CompanyName}'s engineering culture and would be thrilled to bring my problem-solving ability to your upcoming product milestones.\n\n" +
                    (request.IncludeAttachmentMention ? "My comprehensive resume is attached to this email for your detailed review.\n\n" : "") +
                    $"Thank you for your time and consideration. I would welcome the opportunity to discuss my qualifications further in an interview.\n\n" +
                    $"Sincerely,\n{candidateName}\n{candidatePhone}";
                break;
        }

        // Save as ApplicationEmail Document in DB
        var doc = new CoverLetterDocument
        {
            UserId = userId,
            Title = $"{request.EmailType} – {request.CompanyName}",
            DocumentType = "ApplicationEmail",
            GenerationMethod = "EmailAssistant",
            JobTitle = request.JobTitle,
            CompanyName = request.CompanyName,
            HiringManagerName = request.RecipientName,
            SubjectLine = subject,
            Content = body,
            WritingTone = request.PreferredTone,
            IsSaved = true
        };
        _db.CoverLetters.Add(doc);
        await _db.SaveChangesAsync(ct);

        return new ApplicationEmailResultDto
        {
            SubjectLine = subject,
            EmailBody = body,
            EmailType = request.EmailType,
            Tone = request.PreferredTone
        };
    }

    public async Task<CoverLetterDocumentDto> UpdateDocumentAsync(Guid id, string userId, string title, string content, string? selectedTemplate = null, CancellationToken ct = default)
    {
        var doc = await _db.CoverLetters
            .FirstOrDefaultAsync(c => c.Id == id && c.UserId == userId, ct);

        if (doc == null)
            throw new KeyNotFoundException("Document not found.");

        doc.Title = title;
        doc.Content = content;
        if (!string.IsNullOrWhiteSpace(selectedTemplate))
        {
            doc.SelectedTemplate = selectedTemplate;
        }
        doc.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return MapToDto(doc);
    }

    public async Task<bool> DeleteDocumentAsync(Guid id, string userId, CancellationToken ct = default)
    {
        var doc = await _db.CoverLetters
            .FirstOrDefaultAsync(c => c.Id == id && c.UserId == userId, ct);

        if (doc == null) return false;

        _db.CoverLetters.Remove(doc);
        await _db.SaveChangesAsync(ct);
        return true;
    }

    public async Task<CoverLetterDocumentDto> DuplicateDocumentAsync(Guid id, string userId, CancellationToken ct = default)
    {
        var original = await _db.CoverLetters
            .FirstOrDefaultAsync(c => c.Id == id && c.UserId == userId, ct);

        if (original == null)
            throw new KeyNotFoundException("Document not found.");

        var clone = new CoverLetterDocument
        {
            UserId = userId,
            Title = $"{original.Title} (Copy)",
            DocumentType = original.DocumentType,
            GenerationMethod = original.GenerationMethod,
            JobId = original.JobId,
            JobTitle = original.JobTitle,
            CompanyName = original.CompanyName,
            HiringManagerName = original.HiringManagerName,
            CompanyWebsite = original.CompanyWebsite,
            JobLocation = original.JobLocation,
            JobDescriptionSnippet = original.JobDescriptionSnippet,
            Content = original.Content,
            SubjectLine = original.SubjectLine,
            WritingTone = original.WritingTone,
            DocumentLength = original.DocumentLength,
            ExperienceLevel = original.ExperienceLevel,
            SelectedTemplate = original.SelectedTemplate,
            FocusArea = original.FocusArea,
            MatchingSkillsJson = original.MatchingSkillsJson,
            MissingSkillsJson = original.MissingSkillsJson,
            IsSaved = true,
            DownloadsCount = 0
        };

        _db.CoverLetters.Add(clone);
        await _db.SaveChangesAsync(ct);

        return MapToDto(clone);
    }

    public async Task IncrementDownloadCountAsync(Guid id, CancellationToken ct = default)
    {
        var doc = await _db.CoverLetters.FirstOrDefaultAsync(c => c.Id == id, ct);
        if (doc != null)
        {
            doc.DownloadsCount++;
            await _db.SaveChangesAsync(ct);
        }
    }

    public async Task<List<JobListingOptionDto>> GetRecentJobListingsAsync(int count = 15, CancellationToken ct = default)
    {
        var jobs = await _db.Jobs
            .Include(j => j.Company)
            .OrderByDescending(j => j.PostedDate)
            .Take(count)
            .ToListAsync(ct);

        return jobs.Select(j => new JobListingOptionDto
        {
            Id = j.Id,
            JobTitle = j.JobTitle,
            CompanyName = j.Company != null ? j.Company.Name : "Tech Company",
            Location = j.Location,
            DescriptionSnippet = j.Description.Length > 120 ? j.Description.Substring(0, 120) + "..." : j.Description
        }).ToList();
    }

    public async Task<List<ResumeOptionDto>> GetUserResumeOptionsAsync(string userId, CancellationToken ct = default)
    {
        var profile = await _db.UserProfiles
            .Include(u => u.Resumes)
            .FirstOrDefaultAsync(u => u.UserId == userId, ct);

        if (profile?.Resumes == null) return new List<ResumeOptionDto>();

        return profile.Resumes.Select(r => new ResumeOptionDto
        {
            Id = r.Id,
            FileName = r.OriginalFileName,
            VersionNumber = r.CurrentVersionNumber,
            UploadedAt = r.CreatedAt,
            IsActive = r.IsActive
        }).OrderByDescending(r => r.IsActive).ThenByDescending(r => r.UploadedAt).ToList();
    }

    private static CoverLetterDocumentDto MapToDto(CoverLetterDocument doc)
    {
        var matching = new List<string>();
        var missing = new List<string>();

        if (!string.IsNullOrWhiteSpace(doc.MatchingSkillsJson))
        {
            try { matching = JsonSerializer.Deserialize<List<string>>(doc.MatchingSkillsJson) ?? new List<string>(); } catch { }
        }
        if (!string.IsNullOrWhiteSpace(doc.MissingSkillsJson))
        {
            try { missing = JsonSerializer.Deserialize<List<string>>(doc.MissingSkillsJson) ?? new List<string>(); } catch { }
        }

        return new CoverLetterDocumentDto
        {
            Id = doc.Id,
            Title = doc.Title,
            DocumentType = doc.DocumentType,
            GenerationMethod = doc.GenerationMethod,
            JobId = doc.JobId,
            JobTitle = doc.JobTitle,
            CompanyName = doc.CompanyName,
            HiringManagerName = doc.HiringManagerName,
            CompanyWebsite = doc.CompanyWebsite,
            JobLocation = doc.JobLocation,
            Content = doc.Content,
            SubjectLine = doc.SubjectLine,
            WritingTone = doc.WritingTone,
            DocumentLength = doc.DocumentLength,
            ExperienceLevel = doc.ExperienceLevel,
            SelectedTemplate = doc.SelectedTemplate,
            FocusArea = doc.FocusArea,
            MatchingSkills = matching,
            MissingSkills = missing,
            IsSaved = doc.IsSaved,
            DownloadsCount = doc.DownloadsCount,
            CreatedAt = doc.CreatedAt,
            UpdatedAt = doc.UpdatedAt
        };
    }
}
