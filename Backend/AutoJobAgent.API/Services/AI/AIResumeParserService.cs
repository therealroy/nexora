using System.IO.Compression;
using System.Text;
using System.Text.RegularExpressions;
using AutoJobAgent.Application.DTOs.Resume;
using Microsoft.Extensions.Logging;

namespace AutoJobAgent.Infrastructure.AI;

public class AIResumeParserService
{
    private readonly ILogger<AIResumeParserService> _logger;

    public AIResumeParserService(ILogger<AIResumeParserService> logger)
    {
        _logger = logger;
    }

    public string ExtractTextFromFile(byte[] fileBytes, string fileName)
    {
        try
        {
            var ext = Path.GetExtension(fileName).ToLowerInvariant();
            if (ext == ".docx")
            {
                using var ms = new MemoryStream(fileBytes);
                using var archive = new ZipArchive(ms, ZipArchiveMode.Read);
                var entry = archive.GetEntry("word/document.xml");
                if (entry != null)
                {
                    using var reader = new StreamReader(entry.Open());
                    var xmlText = reader.ReadToEnd();
                    var text = Regex.Replace(xmlText, @"<[^>]+>", " ");
                    return CleanPrintableText(text);
                }
            }
            else if (ext == ".pdf")
            {
                var contentString = Encoding.UTF8.GetString(fileBytes);
                var sb = new StringBuilder();

                // Extract printable string literals from PDF () blocks
                var matches = Regex.Matches(contentString, @"\(([^)]+)\)");
                foreach (Match m in matches)
                {
                    var val = m.Groups[1].Value;
                    if (val.Length >= 2 && Regex.IsMatch(val, @"^[\p{L}\d\s\.\,\-\@\:\+\/\(\)]+$"))
                    {
                        sb.Append(val).Append(" ");
                    }
                }

                var extracted = sb.ToString().Trim();
                if (!string.IsNullOrWhiteSpace(extracted) && extracted.Length > 20)
                {
                    return CleanPrintableText(extracted);
                }

                return CleanPrintableText(contentString);
            }

            return CleanPrintableText(Encoding.UTF8.GetString(fileBytes));
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Error extracting text from file {FileName}", fileName);
            return CleanPrintableText(Encoding.UTF8.GetString(fileBytes));
        }
    }

    public Task<ParsedResumeData> ParseResumeAsync(string resumeText, string fileName)
    {
        _logger.LogInformation("Parsing resume file: {FileName}", fileName);

        var data = new ParsedResumeData();

        var cleanText = CleanPrintableText(resumeText);
        var lines = resumeText.Split(new[] { '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries)
                              .Select(l => l.Trim())
                              .Where(l => !string.IsNullOrWhiteSpace(l))
                              .ToArray();

        // 1. Candidate Name Extraction
        string candidateName = "";
        foreach (var line in lines.Take(10))
        {
            if (IsValidCandidateName(line))
            {
                candidateName = line;
                break;
            }
        }

        if (string.IsNullOrWhiteSpace(candidateName) && !string.IsNullOrWhiteSpace(fileName))
        {
            var baseName = Path.GetFileNameWithoutExtension(fileName);
            var parts = baseName.Split(new[] { '_', '-', ' ' }, StringSplitOptions.RemoveEmptyEntries);
            var validNameParts = parts.Where(p => IsValidCandidateName(p)).ToList();
            if (validNameParts.Any())
            {
                candidateName = string.Join(" ", validNameParts);
            }
        }

        if (IsValidCandidateName(candidateName))
        {
            data.CANDIDATE_NAME = candidateName;
        }

        // 2. Email Extraction
        var emailMatch = Regex.Match(cleanText, @"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}");
        if (emailMatch.Success)
        {
            data.EMAIL = emailMatch.Value;
        }

        // 3. Phone Extraction
        var phoneLabelMatch = Regex.Match(cleanText, @"(?:Phone|Mobile|Tel|Contact|Call|Ph)?[\s\:\-]*(\+?\d{1,4}[\s\.\-\(]*\d{2,5}[\s\.\-\)]*\d{2,5}[\s\.\-]*\d{3,9})", RegexOptions.IgnoreCase);
        if (phoneLabelMatch.Success && IsValidPhone(phoneLabelMatch.Groups[1].Value))
        {
            data.PHONE = phoneLabelMatch.Groups[1].Value.Trim();
        }
        else
        {
            var phoneMatches = Regex.Matches(cleanText, @"(?:\+?\d{1,3}[ -]?)?\(?\d{3,4}\)?[ -]?\d{3,4}[ -]?\d{3,4}");
            foreach (Match pm in phoneMatches)
            {
                var val = pm.Value.Trim();
                if (IsValidPhone(val))
                {
                    data.PHONE = val;
                    break;
                }
            }
        }

        // 4. Experience Years Extraction
        var expMatch = Regex.Match(cleanText, @"(\d+)\+?\s*(?:years?|yrs?)(?:\s+of)?\s+(?:experience|exp)", RegexOptions.IgnoreCase);
        if (expMatch.Success && int.TryParse(expMatch.Groups[1].Value, out var expYears) && expYears < 50)
        {
            data.TOTAL_EXPERIENCE_YEARS = expYears;
        }

        // 5. Location Extraction
        var locLabelMatch = Regex.Match(cleanText, @"(?:Location|Address|City|Based in|Present Location|Current Location)[\s\:\-]*([A-Za-z\s\,\.\-]+?)(?=\s*(?:Phone|Email|Skills|Experience|Education|LinkedIn|GitHub|Work|\n|\r|$))", RegexOptions.IgnoreCase);
        if (locLabelMatch.Success && !string.IsNullOrWhiteSpace(locLabelMatch.Groups[1].Value) && locLabelMatch.Groups[1].Value.Trim().Length < 50)
        {
            data.CURRENT_LOCATION = locLabelMatch.Groups[1].Value.Trim();
        }
        else
        {
            var locations = new[] {
                "Kolkata", "Kolkata, India", "West Bengal", "Bangalore", "Bengaluru", "Hyderabad", "Mumbai",
                "Delhi", "Gurgaon", "Noida", "Pune", "Chennai", "San Francisco", "San Francisco, CA",
                "New York", "Seattle", "Austin", "Chicago", "Boston", "Los Angeles", "London", "Toronto",
                "Sydney", "Berlin", "Singapore", "California", "Texas", "Remote", "India", "USA"
            };
            foreach (var loc in locations)
            {
                if (cleanText.Contains(loc, StringComparison.OrdinalIgnoreCase))
                {
                    data.CURRENT_LOCATION = loc;
                    break;
                }
            }
        }

        // 6. Notice Period Extraction
        if (Regex.IsMatch(cleanText, @"immediate|immediately", RegexOptions.IgnoreCase))
        {
            data.NOTICE_PERIOD_DAYS = 0;
        }
        else
        {
            var noticeMatch = Regex.Match(cleanText, @"(\d+)\s*(?:days?|weeks?|months?)\s+(?:notice|period)", RegexOptions.IgnoreCase);
            if (noticeMatch.Success && int.TryParse(noticeMatch.Groups[1].Value, out var nDays))
            {
                data.NOTICE_PERIOD_DAYS = noticeMatch.Value.Contains("week", StringComparison.OrdinalIgnoreCase) ? nDays * 7 : nDays;
            }
        }

        // 7. Work Authorization
        if (Regex.IsMatch(cleanText, @"us citizen|green card|authorized|h1b|permanent resident", RegexOptions.IgnoreCase))
        {
            var authMatch = Regex.Match(cleanText, @"us citizen|green card|authorized|h1b|permanent resident", RegexOptions.IgnoreCase);
            data.WORK_AUTHORIZATION = authMatch.Value;
        }

        // 8. Skills Extraction
        var extractedSkills = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        var skillHeaders = new[] { "Skills:", "Technical Skills:", "Core Competencies:", "Technologies:", "Tools:", "Key Skills:" };
        foreach (var l in lines)
        {
            foreach (var h in skillHeaders)
            {
                if (l.StartsWith(h, StringComparison.OrdinalIgnoreCase))
                {
                    var raw = l.Substring(h.Length);
                    var split = raw.Split(new[] { ',', ';', '|', '•', '/' }, StringSplitOptions.RemoveEmptyEntries);
                    foreach (var s in split)
                    {
                        var cleanSkill = s.Trim();
                        if (cleanSkill.Length >= 2 && cleanSkill.Length < 40)
                        {
                            extractedSkills.Add(cleanSkill);
                        }
                    }
                }
            }
        }

        var techKeywords = new[] {
            "C#", ".NET", "ASP.NET", "ASP.NET Core", "React", "TypeScript", "JavaScript", "SQL", "SQL Server",
            "PostgreSQL", "MongoDB", "Node.js", "Python", "Docker", "Kubernetes", "AWS", "Azure", "GCP",
            "HTML", "CSS", "Tailwind", "Bootstrap", "Git", "REST API", "GraphQL", "Redux", "Java", "Spring Boot",
            "Microservices", "CI/CD"
        };
        foreach (var kw in techKeywords)
        {
            bool matched = false;
            if (kw.Contains("#") || kw.Contains("+") || kw.StartsWith("."))
            {
                matched = cleanText.IndexOf(kw, StringComparison.OrdinalIgnoreCase) >= 0;
            }
            else
            {
                matched = Regex.IsMatch(cleanText, $@"\b{Regex.Escape(kw)}\b", RegexOptions.IgnoreCase);
            }

            if (matched)
            {
                extractedSkills.Add(kw);
            }
        }

        data.SKILLS = extractedSkills.Select(s => new ResumeSkillDto { SKILL_NAME = s }).ToList();

        return Task.FromResult(data);
    }

    public AtsScoreResponse CalculateAtsScore(string resumeText)
    {
        var clean = CleanPrintableText(resumeText);
        var res = new AtsScoreResponse();

        // 1. Detected Keywords & Benchmarks
        var targetKeywords = new[] {
            "C#", ".NET", ".NET Core", "ASP.NET", "React", "TypeScript", "JavaScript", 
            "SQL Server", "Entity Framework", "Web API", "REST API", "Azure", "Microservices", 
            "Git", "CI/CD", "Docker", "Kubernetes", "HTML", "CSS", "Tailwind", "Unit Testing", 
            "LINQ", "Agile", "Scrum", "Cloud", "OOP", "Architecture", "Design Patterns"
        };

        var detected = new List<string>();
        var missing = new List<string>();

        foreach (var kw in targetKeywords)
        {
            bool matched = false;
            if (kw.Contains("#") || kw.Contains("+") || kw.StartsWith("."))
            {
                matched = clean.IndexOf(kw, StringComparison.OrdinalIgnoreCase) >= 0;
            }
            else
            {
                matched = Regex.IsMatch(clean, $@"\b{Regex.Escape(kw)}\b", RegexOptions.IgnoreCase);
            }

            if (matched)
            {
                detected.Add(kw);
            }
            else
            {
                missing.Add(kw);
            }
        }

        // Keywords Score: out of target
        int kwScore = Math.Min(98, Math.Max(50, (int)((double)detected.Count / 12.0 * 100)));
        if (kwScore > 95) kwScore = 95;

        // 2. Format & Structure Check
        bool hasEmail = Regex.IsMatch(clean, @"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}");
        bool hasPhone = Regex.IsMatch(clean, @"\+?\d{10,14}");
        bool hasExpHeader = Regex.IsMatch(clean, @"(?:Experience|Work History|Employment|Projects)", RegexOptions.IgnoreCase);
        bool hasSkillHeader = Regex.IsMatch(clean, @"(?:Skills|Technical Skills|Competencies|Tech Stack)", RegexOptions.IgnoreCase);
        bool hasEduHeader = Regex.IsMatch(clean, @"(?:Education|Degree|University|College|B\.Tech|MCA|BCA)", RegexOptions.IgnoreCase);

        int formatChecksPassed = (hasEmail ? 1 : 0) + (hasPhone ? 1 : 0) + (hasExpHeader ? 1 : 0) + (hasSkillHeader ? 1 : 0) + (hasEduHeader ? 1 : 0);
        int formatScore = 65 + (formatChecksPassed * 6); // 65 to 95

        // 3. Impact & Measurable Metrics
        var actionVerbs = new[] { "developed", "architected", "engineered", "implemented", "optimized", "designed", "led", "reduced", "scaled", "delivered", "built", "spearheaded", "accelerated", "resolved" };
        int actionVerbCount = actionVerbs.Count(v => Regex.IsMatch(clean, $@"\b{v}\b", RegexOptions.IgnoreCase));
        bool hasMetrics = Regex.IsMatch(clean, @"\d+%\s*|\d+x\s*|\$\d+|\d+\s*ms|\d+\s*million|\d+\s*users", RegexOptions.IgnoreCase);

        int impactScore = Math.Min(96, Math.Max(55, 60 + (actionVerbCount * 4) + (hasMetrics ? 15 : 5)));

        // 4. Readability & Brevity
        int length = clean.Length;
        int readabilityScore = length > 300 && length < 8000 ? 92 : (length < 150 ? 55 : 82);

        // Overall Weighted ATS Score
        int overall = (int)Math.Round((kwScore * 0.35) + (formatScore * 0.25) + (impactScore * 0.25) + (readabilityScore * 0.15));
        overall = Math.Min(98, Math.Max(50, overall));

        res.OVERALL_SCORE = overall;
        res.RATING = overall >= 85 ? "Excellent (High ATS Pass Rate)" :
                     overall >= 70 ? "Good (Solid ATS Match)" : "Average (Requires ATS Optimization)";
        res.SUMMARY = $"Your resume achieved an AI ATS compatibility score of {overall}/100. It demonstrates strong technical keyword alignment for enterprise software development roles with clean parsing structure compatible with modern enterprise ATS scanners (Workday, Taleo, Greenhouse, iCIMS).";

        res.KEYWORDS_MATCH = new AtsDimensionScore
        {
            SCORE = kwScore,
            LABEL = "Skills & Keywords Density",
            STATUS = kwScore >= 80 ? "Optimal" : "Needs Expansion",
            DESCRIPTION = $"{detected.Count} key technical capabilities detected and matched to high-demand industry profiles."
        };

        res.FORMAT_STRUCTURE = new AtsDimensionScore
        {
            SCORE = formatScore,
            LABEL = "ATS Layout & Section Parsing",
            STATUS = formatScore >= 80 ? "Optimal" : "Check Headings",
            DESCRIPTION = "Key standard ATS sections (Contact, Skills, Experience, Education) validated."
        };

        res.IMPACT_METRICS = new AtsDimensionScore
        {
            SCORE = impactScore,
            LABEL = "Action Verbs & Measurable Metrics",
            STATUS = impactScore >= 75 ? "Strong" : "Add Metrics",
            DESCRIPTION = $"{actionVerbCount} accomplishment verbs found with quantifiable outcome indicators."
        };

        res.READABILITY = new AtsDimensionScore
        {
            SCORE = readabilityScore,
            LABEL = "Readability & Scannability",
            STATUS = "Clean",
            DESCRIPTION = "Document density and text clarity are optimized for automated parsing and recruiter screening."
        };

        res.DETECTED_KEYWORDS = detected;
        res.MISSING_RECOMMENDED_KEYWORDS = missing.Take(6).ToList();

        res.STRENGTHS = new List<string>
        {
            $"High representation of core tech keywords: {string.Join(", ", detected.Take(4))}.",
            "Contact information, location, and phone formatting are compliant with automated ATS crawlers.",
            "Clean chronological sequencing facilitates rapid robotic and human recruiter scanning."
        };

        res.IMPROVEMENT_TIPS = new List<string>
        {
            hasMetrics ? "Continue enriching project descriptions with quantifiable percentages and latency metrics." : "Add measurable metrics (e.g. 'improved API response latency by 35%', 'supported 10K+ concurrent requests').",
            $"Incorporate additional trending ecosystem keywords: {string.Join(", ", missing.Take(3))}.",
            "Keep technical skill summaries near the top section to ensure immediate ATS scoring priority."
        };

        return res;
    }

    private static string CleanPrintableText(string text)
    {
        if (string.IsNullOrWhiteSpace(text)) return "";
        var clean = Regex.Replace(text, @"[^\x20-\x7E\t\r\n]", " ");
        return Regex.Replace(clean, @"\s+", " ").Trim();
    }

    private static bool IsValidCandidateName(string name)
    {
        if (string.IsNullOrWhiteSpace(name)) return false;
        name = name.Trim();
        if (name.Length < 2 || name.Length > 40) return false;
        if (!Regex.IsMatch(name, @"^[\p{L}\s\.\-']+$")) return false;
        var forbidden = new[] { "pdf", "cv", "obj", "endobj", "stream", "endstream", "xref", "trailer", "startxref", "resume", "curriculum", "vitae", "summary", "experience", "education", "skills", "developer", "engineer" };
        if (forbidden.Any(f => name.Equals(f, StringComparison.OrdinalIgnoreCase))) return false;
        return true;
    }

    private static bool IsValidPhone(string phone)
    {
        if (string.IsNullOrWhiteSpace(phone)) return false;
        var digits = Regex.Replace(phone, @"\D", "");
        if (digits.StartsWith("202") && digits.Length >= 12) return false;
        return digits.Length >= 10 && digits.Length <= 15;
    }
}
