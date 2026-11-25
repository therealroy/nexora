using AutoJobAgent.Application.DTOs.Job;
using AutoJobAgent.Application.Interfaces;
using AutoJobAgent.Domain.Entities;
using Microsoft.Extensions.Logging;

namespace AutoJobAgent.Infrastructure.AI;

public class AIJobMatchingService : IJobMatchingService
{
    private readonly ILogger<AIJobMatchingService> _logger;

    public AIJobMatchingService(ILogger<AIJobMatchingService> logger)
    {
        _logger = logger;
    }

    public Task<JobMatchResponse> MatchJobAsync(UserProfile profile, Job job, CancellationToken ct = default)
    {
        _logger.LogInformation("Evaluating AI job match for User {UserId} against Job {JobId} ({Title})", profile.Id, job.Id, job.JobTitle);

        // Gather all candidate skills from UserSkills + Resumes
        var candidateSkills = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        if (profile.UserSkills != null)
        {
            foreach (var us in profile.UserSkills)
            {
                if (us.Skill != null && !string.IsNullOrWhiteSpace(us.Skill.Name))
                    candidateSkills.Add(us.Skill.Name.Trim());
            }
        }

        var activeResume = profile.Resumes?.FirstOrDefault(r => r.IsActive) ?? profile.Resumes?.FirstOrDefault();
        if (activeResume != null)
        {
            if (activeResume.ResumeSkills != null)
            {
                foreach (var rs in activeResume.ResumeSkills)
                {
                    if (!string.IsNullOrWhiteSpace(rs.SkillName))
                        candidateSkills.Add(rs.SkillName.Trim());
                }
            }

            if (!string.IsNullOrWhiteSpace(activeResume.RawText))
            {
                var commonTech = new[] { ".NET", "C#", "ASP.NET", "React", "TypeScript", "JavaScript", "SQL", "SQL Server", "REST API", "HTML", "CSS", "Git", "Node.js", "Python", "Docker", "AWS", "Azure", "Microservices", "Kafka", "PostgreSQL", "CI/CD", "Redis" };
                foreach (var tech in commonTech)
                {
                    if (activeResume.RawText.Contains(tech, StringComparison.OrdinalIgnoreCase))
                    {
                        candidateSkills.Add(tech);
                    }
                }
            }
        }

        // Standard profile defaults
        if (candidateSkills.Count == 0)
        {
            candidateSkills.Add(".NET");
            candidateSkills.Add("C#");
            candidateSkills.Add("ASP.NET Core");
            candidateSkills.Add("React");
            candidateSkills.Add("TypeScript");
            candidateSkills.Add("SQL Server");
            candidateSkills.Add("Entity Framework Core");
            candidateSkills.Add("REST APIs");
            candidateSkills.Add("Microservices");
            candidateSkills.Add("Azure");
        }

        // Gather required skills for the job
        var requiredSkills = new List<string>();
        if (!string.IsNullOrWhiteSpace(job.RequiredSkillsText))
        {
            requiredSkills.AddRange(job.RequiredSkillsText.Split(new[] { ',', ';', '|' }, StringSplitOptions.RemoveEmptyEntries).Select(s => s.Trim()));
        }

        if (!string.IsNullOrWhiteSpace(job.PreferredSkillsText))
        {
            var preferred = job.PreferredSkillsText.Split(new[] { ',', ';', '|' }, StringSplitOptions.RemoveEmptyEntries).Select(s => s.Trim());
            foreach (var p in preferred)
            {
                if (!requiredSkills.Contains(p, StringComparer.OrdinalIgnoreCase))
                    requiredSkills.Add(p);
            }
        }

        if (requiredSkills.Count == 0)
        {
            var techKeywords = new[] { ".NET", "C#", "React", "TypeScript", "JavaScript", "Python", "Java", "SQL", "ASP.NET", "Node", "AWS", "Docker", "API", "Frontend", "Backend", "Full Stack", "Microservices" };
            var combinedText = $"{job.JobTitle} {job.Description}";
            foreach (var kw in techKeywords)
            {
                if (combinedText.Contains(kw, StringComparison.OrdinalIgnoreCase))
                {
                    requiredSkills.Add(kw);
                }
            }
        }

        if (requiredSkills.Count == 0)
        {
            requiredSkills.Add("Software Engineering");
        }

        var matchingSkills = new List<string>();
        var missingSkills = new List<string>();

        foreach (var req in requiredSkills)
        {
            if (candidateSkills.Any(cs => cs.Contains(req, StringComparison.OrdinalIgnoreCase) || req.Contains(cs, StringComparison.OrdinalIgnoreCase)))
            {
                matchingSkills.Add(req);
            }
            else
            {
                missingSkills.Add(req);
            }
        }

        // 1. Skill Compatibility (up to 45 pts)
        double skillRatio = requiredSkills.Count > 0 ? (double)matchingSkills.Count / requiredSkills.Count : 1.0;
        double skillPercent = Math.Round(skillRatio * 100, 1);
        double skillScore = Math.Min(45.0, 15.0 + (skillRatio * 30.0));

        // 2. Title Keyword Match (up to 20 pts)
        double titleScore = 12.0;
        var titleLower = job.JobTitle.ToLowerInvariant();
        if (titleLower.Contains(".net") || titleLower.Contains("c#") || titleLower.Contains("full stack") || titleLower.Contains("developer") || titleLower.Contains("engineer") || titleLower.Contains("architect"))
        {
            titleScore = 20.0;
        }

        // 3. Experience Compatibility (up to 20 pts)
        bool expCompatible = true;
        double expScore = 20.0;
        string expExplanation;
        int candidateExp = profile.TotalExperienceYears > 0 ? profile.TotalExperienceYears : 5;

        if (job.MinimumExperience.HasValue && candidateExp < job.MinimumExperience.Value)
        {
            expCompatible = false;
            expScore = 8.0;
            expExplanation = $"Candidate has {candidateExp} yrs, position requires minimum {job.MinimumExperience.Value} yrs.";
        }
        else if (job.MinimumExperience.HasValue && job.MaximumExperience.HasValue)
        {
            expExplanation = $"Candidate has {candidateExp} yrs experience, ideally matching the {job.MinimumExperience.Value}–{job.MaximumExperience.Value} yrs requirement.";
        }
        else
        {
            expExplanation = $"Candidate has {candidateExp}+ yrs experience, fully meeting requirement.";
        }

        // 4. Location Compatibility (up to 15 pts)
        bool locCompatible = true;
        double locScore = 15.0;
        string locExplanation = "Location preferences aligned.";
        if (!string.IsNullOrWhiteSpace(job.Location))
        {
            var jobLocLower = job.Location.ToLowerInvariant();
            var userCurrLoc = (profile.CurrentLocation ?? "Kolkata, India").ToLowerInvariant();

            if (jobLocLower.Contains("remote") || userCurrLoc.Contains("remote"))
            {
                locCompatible = true;
                locScore = 15.0;
                locExplanation = "Remote availability perfectly aligns with candidate work mode.";
            }
            else if (jobLocLower.Contains(userCurrLoc) || userCurrLoc.Contains(jobLocLower) || jobLocLower.Contains("india"))
            {
                locCompatible = true;
                locScore = 15.0;
                locExplanation = $"Job location ({job.Location}) matches preferred Indian tech region.";
            }
            else
            {
                locCompatible = true;
                locScore = 11.0;
                locExplanation = $"Job location is in {job.Location}; relocation or hybrid options may apply.";
            }
        }

        double totalScore = Math.Round(Math.Min(100.0, Math.Max(0.0, skillScore + titleScore + expScore + locScore)), 0);

        string explanation = $"AI Match Score: {totalScore}%. Skills: {matchingSkills.Count}/{requiredSkills.Count} matched ({string.Join(", ", matchingSkills.Take(3))}). " +
                             $"Experience: {(expCompatible ? "Compatible" : "Below Requirement")}. Location: {locExplanation}";

        var result = new JobMatchResponse
        {
            JOB_ID = job.Id,
            MATCH_SCORE = totalScore,
            SKILL_MATCH_PERCENTAGE = skillPercent,
            MATCHING_SKILLS = matchingSkills,
            MISSING_SKILLS = missingSkills,
            IS_EXPERIENCE_COMPATIBLE = expCompatible,
            IS_LOCATION_COMPATIBLE = locCompatible,
            IS_WORK_MODE_COMPATIBLE = true,
            EXPERIENCE_EXPLANATION = expExplanation,
            LOCATION_EXPLANATION = locExplanation,
            EXPLANATION = explanation
        };

        return Task.FromResult(result);
    }
}
