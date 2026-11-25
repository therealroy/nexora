using System.Text.Json;
using AutoJobAgent.Application.DTOs.CareerRoadmap;
using AutoJobAgent.Application.Interfaces;
using AutoJobAgent.Domain.Entities;
using AutoJobAgent.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Serilog;

namespace AutoJobAgent.Infrastructure.Services;

public class CareerRoadmapService : ICareerRoadmapService
{
    private readonly ApplicationDbContext _db;

    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public CareerRoadmapService(ApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<CareerRoadmapDto> GenerateRoadmapAsync(string userId, CareerAssessmentRequest request, CancellationToken ct = default)
    {
        var targetRole = string.IsNullOrWhiteSpace(request.TargetRole) ? "Full Stack .NET Developer" : request.TargetRole.Trim();
        var currentRole = string.IsNullOrWhiteSpace(request.CurrentRole) ? (request.CareerStatus == "Student" ? "Computer Science Student" : "Software Engineer") : request.CurrentRole.Trim();

        // 1. Gather Candidate Skills
        var currentSkills = (request.CurrentSkills != null && request.CurrentSkills.Count > 0)
            ? request.CurrentSkills.Select(s => s.Trim()).Where(s => !string.IsNullOrEmpty(s)).Distinct(StringComparer.OrdinalIgnoreCase).ToList()
            : await GetUserProfileSkillsAsync(userId, ct);

        if (currentSkills.Count == 0)
        {
            currentSkills = new List<string> { "C#", "SQL", "JavaScript", "HTML/CSS", "Git" };
        }

        // 2. Derive Required Skills based on Target Role
        var requiredSkills = GetRequiredSkillsForTargetRole(targetRole);
        var matchingSkills = currentSkills.Where(s => requiredSkills.Any(r => r.Equals(s, StringComparison.OrdinalIgnoreCase))).ToList();
        var missingSkills = requiredSkills.Where(r => !currentSkills.Any(s => s.Equals(r, StringComparison.OrdinalIgnoreCase))).ToList();

        // 3. Calculate dynamic duration based on daily learning hours & experience gap
        int missingCount = missingSkills.Count;
        int hours = Math.Max(1, request.DailyHoursAvailable);
        int totalMonths = Math.Clamp((int)Math.Ceiling((missingCount * 18.0) / (hours * 25.0)), 4, 10);

        int initialReadiness = Math.Clamp((int)Math.Round((double)matchingSkills.Count / Math.Max(1, requiredSkills.Count) * 70.0) + (request.ExperienceYears * 3), 20, 85);

        // 4. Generate Dynamic Phases & Tasks
        var phases = GenerateDynamicPhases(targetRole, currentRole, currentSkills, missingSkills, totalMonths);

        // 5. Generate Certifications, Courses, Projects, Interview Topics & Strategy
        var certs = GenerateCertifications(targetRole);
        var courses = GenerateCourses(targetRole, missingSkills);
        var projects = GenerateProjects(targetRole, missingSkills);
        var interviewTopics = GenerateInterviewTopics(targetRole);
        var jobStrategy = GenerateJobStrategy(request.CareerStatus, targetRole, request.ExperienceYears);
        var nextAction = missingSkills.Count > 0 
            ? $"Master foundational concepts of {missingSkills[0]} and complete Phase 1 milestone exercises."
            : $"Begin advanced system design drills and build capstone project for {targetRole}.";

        // 6. Deactivate previous active roadmaps for this user
        var existingActive = await _db.CareerRoadmaps
            .Where(r => r.UserId == userId && r.IsActive)
            .ToListAsync(ct);
        foreach (var r in existingActive)
        {
            r.IsActive = false;
        }

        // 7. Create Entity
        var roadmap = new CareerRoadmap
        {
            UserId = userId,
            Title = $"{targetRole} Career Acceleration Roadmap",
            CurrentRole = currentRole,
            TargetRole = targetRole,
            CareerStatus = request.CareerStatus,
            ExperienceYears = request.ExperienceYears,
            EducationLevel = request.EducationLevel,
            PreferredIndustry = request.PreferredIndustry,
            CurrentSalaryInr = request.CurrentSalaryInr,
            ExpectedSalaryInr = request.ExpectedSalaryInr,
            DailyHoursAvailable = hours,
            TotalDurationMonths = totalMonths,
            OverallProgressPercent = 0,
            JobReadinessScore = initialReadiness,
            CurrentPhaseNumber = 1,
            CurrentSkillsJson = JsonSerializer.Serialize(currentSkills),
            MissingSkillsJson = JsonSerializer.Serialize(missingSkills),
            RequiredTechStackJson = JsonSerializer.Serialize(requiredSkills),
            RecommendedCertificationsJson = JsonSerializer.Serialize(certs),
            RecommendedCoursesJson = JsonSerializer.Serialize(courses),
            RecommendedProjectsJson = JsonSerializer.Serialize(projects),
            InterviewTopicsJson = JsonSerializer.Serialize(interviewTopics),
            JobStrategy = jobStrategy,
            NextPriorityAction = nextAction,
            IsActive = true,
            Phases = phases
        };

        _db.CareerRoadmaps.Add(roadmap);
        await _db.SaveChangesAsync(ct);

        return await MapToDtoAsync(roadmap, ct);
    }

    public async Task<CareerRoadmapSummaryDto> GetUserRoadmapSummaryAsync(string userId, CancellationToken ct = default)
    {
        var active = await _db.CareerRoadmaps
            .Include(r => r.Phases)
            .Where(r => r.UserId == userId && r.IsActive)
            .OrderByDescending(r => r.CreatedAt)
            .FirstOrDefaultAsync(ct);

        var totalCreated = await _db.CareerRoadmaps.CountAsync(r => r.UserId == userId, ct);

        if (active == null)
        {
            return new CareerRoadmapSummaryDto
            {
                HasActiveRoadmap = false,
                TotalRoadmapsCreated = totalCreated,
                OverallCompletionPercent = 0,
                JobReadinessScore = 0,
                NextRecommendedTask = "Create your personalized AI career roadmap to get started."
            };
        }

        var activeDto = await MapToDtoAsync(active, ct);
        int totalTasks = activeDto.Phases.Sum(p => p.Tasks.Count);
        int completedTasks = activeDto.Phases.Sum(p => p.Tasks.Count(t => t.IsCompleted));

        var nextTask = activeDto.Phases
            .SelectMany(p => p.Tasks)
            .FirstOrDefault(t => !t.IsCompleted)?.Text ?? "All current milestone tasks complete!";

        return new CareerRoadmapSummaryDto
        {
            HasActiveRoadmap = true,
            ActiveRoadmap = activeDto,
            TotalRoadmapsCreated = totalCreated,
            OverallCompletionPercent = activeDto.OverallProgressPercent,
            JobReadinessScore = activeDto.JobReadinessScore,
            SkillsAcquiredCount = activeDto.CurrentSkills.Count,
            SkillsRemainingCount = activeDto.MissingSkills.Count,
            ProjectsCompletedCount = activeDto.Phases.Count(p => p.IsCompleted),
            NextRecommendedTask = nextTask
        };
    }

    public async Task<CareerRoadmapDto?> GetActiveRoadmapAsync(string userId, CancellationToken ct = default)
    {
        var roadmap = await _db.CareerRoadmaps
            .Include(r => r.Phases)
            .Where(r => r.UserId == userId && r.IsActive)
            .OrderByDescending(r => r.CreatedAt)
            .FirstOrDefaultAsync(ct);

        return roadmap != null ? await MapToDtoAsync(roadmap, ct) : null;
    }

    public async Task<List<CareerRoadmapDto>> GetUserRoadmapsAsync(string userId, CancellationToken ct = default)
    {
        var list = await _db.CareerRoadmaps
            .Include(r => r.Phases)
            .Where(r => r.UserId == userId)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync(ct);

        var dtos = new List<CareerRoadmapDto>();
        foreach (var r in list)
        {
            dtos.Add(await MapToDtoAsync(r, ct));
        }
        return dtos;
    }

    public async Task<CareerRoadmapDto?> GetRoadmapByIdAsync(Guid roadmapId, string userId, CancellationToken ct = default)
    {
        var roadmap = await _db.CareerRoadmaps
            .Include(r => r.Phases)
            .FirstOrDefaultAsync(r => r.Id == roadmapId && r.UserId == userId, ct);

        return roadmap != null ? await MapToDtoAsync(roadmap, ct) : null;
    }

    public async Task<CareerRoadmapDto> ToggleTaskAsync(Guid roadmapId, string userId, ToggleRoadmapTaskRequest request, CancellationToken ct = default)
    {
        var roadmap = await _db.CareerRoadmaps
            .Include(r => r.Phases)
            .FirstOrDefaultAsync(r => r.Id == roadmapId && r.UserId == userId, ct);

        if (roadmap == null)
        {
            throw new InvalidOperationException("Career roadmap not found.");
        }

        bool taskFound = false;
        foreach (var phase in roadmap.Phases)
        {
            var tasks = SafeDeserialize<List<CareerRoadmapTaskItemDto>>(phase.TasksJson);
            var target = tasks.FirstOrDefault(t => t.Id == request.TaskId);
            if (target != null)
            {
                target.IsCompleted = request.IsCompleted;
                taskFound = true;

                // Recalculate phase progress
                int completedInPhase = tasks.Count(t => t.IsCompleted);
                phase.ProgressPercent = tasks.Count > 0 ? (int)Math.Round((double)completedInPhase / tasks.Count * 100.0) : 0;
                phase.IsCompleted = phase.ProgressPercent >= 100;
                phase.TasksJson = JsonSerializer.Serialize(tasks);
            }
        }

        if (taskFound)
        {
            // Recalculate overall roadmap completion
            int allTasksCount = 0;
            int allCompletedCount = 0;
            foreach (var phase in roadmap.Phases)
            {
                var tasks = SafeDeserialize<List<CareerRoadmapTaskItemDto>>(phase.TasksJson);
                allTasksCount += tasks.Count;
                allCompletedCount += tasks.Count(t => t.IsCompleted);
            }

            roadmap.OverallProgressPercent = allTasksCount > 0 
                ? (int)Math.Round((double)allCompletedCount / allTasksCount * 100.0) 
                : 0;

            // Recalculate Job Readiness Score dynamically
            int baseScore = 35;
            roadmap.JobReadinessScore = Math.Clamp(baseScore + (int)(roadmap.OverallProgressPercent * 0.60), 20, 98);

            // Determine active phase
            var firstIncomplete = roadmap.Phases.OrderBy(p => p.PhaseNumber).FirstOrDefault(p => !p.IsCompleted);
            roadmap.CurrentPhaseNumber = firstIncomplete?.PhaseNumber ?? roadmap.Phases.Count;

            roadmap.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);
        }

        return await MapToDtoAsync(roadmap, ct);
    }

    public async Task<bool> SetActiveRoadmapAsync(Guid roadmapId, string userId, CancellationToken ct = default)
    {
        var roadmaps = await _db.CareerRoadmaps.Where(r => r.UserId == userId).ToListAsync(ct);
        var target = roadmaps.FirstOrDefault(r => r.Id == roadmapId);
        if (target == null) return false;

        foreach (var r in roadmaps)
        {
            r.IsActive = (r.Id == roadmapId);
        }

        await _db.SaveChangesAsync(ct);
        return true;
    }

    public async Task<bool> DeleteRoadmapAsync(Guid roadmapId, string userId, CancellationToken ct = default)
    {
        var roadmap = await _db.CareerRoadmaps.FirstOrDefaultAsync(r => r.Id == roadmapId && r.UserId == userId, ct);
        if (roadmap == null) return false;

        _db.CareerRoadmaps.Remove(roadmap);
        await _db.SaveChangesAsync(ct);
        return true;
    }

    public Task<List<string>> GetSuggestedTargetRolesAsync(CancellationToken ct = default)
    {
        var roles = new List<string>
        {
            "Full Stack .NET Developer",
            "Cloud Solutions Architect (Azure / AWS)",
            "DevOps & Platform Engineer",
            "AI / Machine Learning Engineer",
            "Data Engineer",
            "Frontend Architect (React / Next.js)",
            "Backend Microservices Engineer",
            "Cybersecurity Specialist",
            "Mobile Application Engineer (Flutter / React Native)"
        };
        return Task.FromResult(roles);
    }

    public async Task<List<RoadmapJobRecommendationDto>> GetMatchingJobsForRoadmapAsync(Guid roadmapId, string userId, CancellationToken ct = default)
    {
        var roadmap = await _db.CareerRoadmaps.FirstOrDefaultAsync(r => r.Id == roadmapId && r.UserId == userId, ct);
        if (roadmap == null) return new List<RoadmapJobRecommendationDto>();

        var targetRole = roadmap.TargetRole;
        var currentSkills = SafeDeserialize<List<string>>(roadmap.CurrentSkillsJson);

        // Fetch real jobs from database matching target role or related tech keywords
        var jobs = await _db.Jobs
            .Include(j => j.Company)
            .OrderByDescending(j => j.PostedDate)
            .Take(40)
            .ToListAsync(ct);

        var recommendations = new List<RoadmapJobRecommendationDto>();
        foreach (var j in jobs)
        {
            var title = j.JobTitle ?? string.Empty;
            var desc = j.Description ?? string.Empty;

            var matching = currentSkills.Where(s => desc.Contains(s, StringComparison.OrdinalIgnoreCase) || title.Contains(s, StringComparison.OrdinalIgnoreCase)).ToList();
            var required = GetRequiredSkillsForTargetRole(targetRole);
            var missing = required.Where(r => !matching.Any(m => m.Equals(r, StringComparison.OrdinalIgnoreCase))).Take(3).ToList();

            int score = Math.Clamp(50 + (matching.Count * 8), 55, 96);

            recommendations.Add(new RoadmapJobRecommendationDto
            {
                Id = j.Id,
                JobTitle = title,
                CompanyName = j.Company?.Name ?? "Tech Company",
                Location = j.Location ?? "Bengaluru, India",
                MatchScorePercent = score,
                MatchingSkills = matching.Take(4).ToList(),
                MissingSkills = missing,
                SalaryRange = "₹12L – ₹28L PA"
            });
        }

        return recommendations.OrderByDescending(r => r.MatchScorePercent).Take(8).ToList();
    }

    // --- Private Helper Methods ---

    private async Task<List<string>> GetUserProfileSkillsAsync(string userId, CancellationToken ct)
    {
        try
        {
            var profile = await _db.UserProfiles
                .Include(p => p.UserSkills)
                    .ThenInclude(us => us.Skill)
                .FirstOrDefaultAsync(p => p.UserId == userId, ct);

            if (profile != null && profile.UserSkills.Count > 0)
            {
                return profile.UserSkills
                    .Where(us => us.Skill != null && !string.IsNullOrWhiteSpace(us.Skill.Name))
                    .Select(us => us.Skill.Name.Trim())
                    .Distinct(StringComparer.OrdinalIgnoreCase)
                    .ToList();
            }
        }
        catch (Exception ex)
        {
            Log.Warning(ex, "Could not fetch user skills from UserProfiles table");
        }

        return new List<string>();
    }

    private static List<string> GetRequiredSkillsForTargetRole(string role)
    {
        var r = role.ToLowerInvariant();
        if (r.Contains("cloud") || r.Contains("architect"))
        {
            return new List<string> { "Cloud Architecture", "Azure / AWS", "Docker & Kubernetes", "Terraform / IaC", "Microservices", "CI/CD Pipelines", "System Design", "Distributed Caching", "Security & IAM" };
        }
        if (r.Contains("devops") || r.Contains("platform"))
        {
            return new List<string> { "Linux Fundamentals", "Docker", "Kubernetes", "CI/CD Pipelines", "Terraform", "Prometheus & Grafana", "GitHub Actions", "Helm", "Cloud Networking" };
        }
        if (r.Contains("ai") || r.Contains("machine learning") || r.Contains("ml"))
        {
            return new List<string> { "Python", "PyTorch / TensorFlow", "Generative AI & LLMs", "RAG & Vector DBs", "LangChain / Semantic Kernel", "Model Evaluation", "Docker", "FastAPI" };
        }
        if (r.Contains("data"))
        {
            return new List<string> { "Advanced SQL", "Python for Data", "Apache Spark", "Apache Kafka", "Airflow Orchestration", "Data Warehousing (Snowflake)", "Data Modeling", "dbt" };
        }
        if (r.Contains("frontend") || r.Contains("react"))
        {
            return new List<string> { "TypeScript", "React 19 & Next.js", "State Management (Zustand/Redux)", "Tailwind CSS", "Web Performance Optimization", "Unit Testing (Jest/Playwright)", "GraphQL & REST", "Micro-Frontends" };
        }

        // Default to Full Stack .NET & Modern Web
        return new List<string> { "C# & .NET 9", "ASP.NET Core Web APIs", "Entity Framework Core", "SQL Server Optimization", "React & TypeScript", "Docker Containers", "Microservices Architecture", "Azure Cloud Services", "CI/CD Pipelines" };
    }

    private static List<CareerRoadmapPhase> GenerateDynamicPhases(string targetRole, string currentRole, List<string> currentSkills, List<string> missingSkills, int totalMonths)
    {
        int p1End = 1;
        int p2End = Math.Max(2, totalMonths / 2);
        int p3End = Math.Max(p2End + 1, totalMonths - 1);
        int p4End = totalMonths;

        var phases = new List<CareerRoadmapPhase>
        {
            new CareerRoadmapPhase
            {
                PhaseNumber = 1,
                Title = "Phase 1 – Foundations & Tooling",
                Duration = $"Month 1 – {p1End}",
                Description = "Establish solid command of language syntax, standard library features, modern developer tooling, and clean coding principles.",
                MilestoneGoal = $"Demonstrate working mastery of core syntax and fundamental idioms for {targetRole}.",
                IsCompleted = false,
                ProgressPercent = 0,
                TasksJson = JsonSerializer.Serialize(new List<CareerRoadmapTaskItemDto>
                {
                    new() { Text = $"Audit and fill conceptual gaps in core language fundamentals and type systems.", Category = "Technical" },
                    new() { Text = $"Configure automated linting, test runners, and local Docker dev environment.", Category = "Tooling" },
                    new() { Text = $"Implement 5 fundamental data structures and clean algorithmic benchmarks.", Category = "Technical" },
                    new() { Text = $"Build a CLI utility tool utilizing async workflows and structured logging.", Category = "Project" }
                }),
                ProjectsJson = JsonSerializer.Serialize(new List<string> { "Async Command-Line Developer Toolkit", "Algorithmic Efficiency Benchmark Suite" }),
                TopicsJson = JsonSerializer.Serialize(new List<string> { "Memory Management", "Clean Architecture Basics", "Git Branching Workflows" })
            },
            new CareerRoadmapPhase
            {
                PhaseNumber = 2,
                Title = "Phase 2 – Core Engineering & Practical Systems",
                Duration = $"Month {p1End + 1} – {p2End}",
                Description = "Learn enterprise frameworks, relational database optimization, secure authentication, and end-to-end API integrations.",
                MilestoneGoal = $"Ship a production-grade full-stack service with relational persistence, JWT auth, and background jobs.",
                IsCompleted = false,
                ProgressPercent = 0,
                TasksJson = JsonSerializer.Serialize(new List<CareerRoadmapTaskItemDto>
                {
                    new() { Text = $"Build RESTful Web APIs following clean architecture and CQRS patterns.", Category = "Technical" },
                    new() { Text = $"Implement indexing, query plan inspection, and connection pooling in SQL Server.", Category = "Database" },
                    new() { Text = $"Integrate secure JWT authentication, OAuth 2.0 flow, and role-based authorization.", Category = "Security" },
                    new() { Text = $"Deliver full integration tests covering critical business transaction paths.", Category = "Testing" }
                }),
                ProjectsJson = JsonSerializer.Serialize(new List<string> { "Enterprise Multi-Tenant SaaS Backend with CQRS", "Real-time Telemetry Dashboard with SignalR / WebSockets" }),
                TopicsJson = JsonSerializer.Serialize(new List<string> { "Entity Framework Core / Dapper", "API Rate Limiting", "Docker Compose Multi-Container Orchestration" })
            },
            new CareerRoadmapPhase
            {
                PhaseNumber = 3,
                Title = "Phase 3 – Advanced Architecture & Scalability",
                Duration = $"Month {p2End + 1} – {p3End}",
                Description = "Scale applications for high concurrency, event-driven microservices, distributed caching, and cloud deployments.",
                MilestoneGoal = $"Design and deploy resilient, distributed architecture capable of handling high transaction volume.",
                IsCompleted = false,
                ProgressPercent = 0,
                TasksJson = JsonSerializer.Serialize(new List<CareerRoadmapTaskItemDto>
                {
                    new() { Text = $"Deploy distributed caching with Redis to achieve sub-10ms response latencies.", Category = "Performance" },
                    new() { Text = $"Implement asynchronous message queues using RabbitMQ or Azure Service Bus.", Category = "Microservices" },
                    new() { Text = $"Package containerized microservices and orchestrate deployment to Kubernetes / Cloud.", Category = "Cloud" },
                    new() { Text = $"Write Infrastructure as Code (IaC) templates for automated reproducible environments.", Category = "DevOps" }
                }),
                ProjectsJson = JsonSerializer.Serialize(new List<string> { "High-Throughput Event-Driven Microservices Platform", "Self-Healing Cloud Infrastructure Pipeline with Terraform" }),
                TopicsJson = JsonSerializer.Serialize(new List<string> { "Distributed Transactions (Saga Pattern)", "Observability (OpenTelemetry & Grafana)", "Zero-Downtime Blue/Green Deployments" })
            },
            new CareerRoadmapPhase
            {
                PhaseNumber = 4,
                Title = "Phase 4 – Interview Mastery & Job Readiness",
                Duration = $"Month {p3End + 1} – {p4End}",
                Description = "Master system design interviews, polish portfolio repositories, optimize ATS resumes, and deploy automated applications.",
                MilestoneGoal = $"Successfully crack Tier-1 technical screens and secure offers matching your target compensation band.",
                IsCompleted = false,
                ProgressPercent = 0,
                TasksJson = JsonSerializer.Serialize(new List<CareerRoadmapTaskItemDto>
                {
                    new() { Text = $"Conduct 10 System Design mock interviews (e.g. Design URL Shortener, Uber, YouTube).", Category = "Interview" },
                    new() { Text = $"Solve 30 curated LeetCode Medium problem patterns (Two Pointers, Graphs, DP).", Category = "Interview" },
                    new() { Text = $"Refactor GitHub repositories with comprehensive architectural diagrams and live demo links.", Category = "Portfolio" },
                    new() { Text = $"Deploy targeted applications via NEXORA AI Smart Apply and activate referral networks.", Category = "JobSearch" }
                }),
                ProjectsJson = JsonSerializer.Serialize(new List<string> { "Production Portfolio Showcase with Live Demos", "Interactive System Design Architecture Blueprint" }),
                TopicsJson = JsonSerializer.Serialize(new List<string> { "Behavioral STAR Stories", "Salary Negotiation Playbooks", "Technical Architecture Whiteboarding" })
            }
        };

        return phases;
    }

    private static List<CareerRoadmapCertificationDto> GenerateCertifications(string targetRole)
    {
        var r = targetRole.ToLowerInvariant();
        if (r.Contains("cloud") || r.Contains("devops") || r.Contains("architect"))
        {
            return new List<CareerRoadmapCertificationDto>
            {
                new() { Name = "Microsoft Certified: Azure Solutions Architect Expert (AZ-305)", Provider = "Microsoft", Level = "Advanced", Url = "https://learn.microsoft.com" },
                new() { Name = "Certified Kubernetes Administrator (CKA)", Provider = "Cloud Native Computing Foundation", Level = "Intermediate", Url = "https://www.cncf.io/certification/cka/" },
                new() { Name = "HashiCorp Certified: Terraform Associate", Provider = "HashiCorp", Level = "Foundational", Url = "https://www.hashicorp.com/certification" }
            };
        }
        if (r.Contains("ai") || r.Contains("data"))
        {
            return new List<CareerRoadmapCertificationDto>
            {
                new() { Name = "DeepLearning.AI Machine Learning Specialization", Provider = "Coursera & Stanford", Level = "Intermediate", Url = "https://www.deeplearning.ai" },
                new() { Name = "Microsoft Certified: Azure AI Engineer Associate (AI-102)", Provider = "Microsoft", Level = "Intermediate", Url = "https://learn.microsoft.com" },
                new() { Name = "TensorFlow Developer Certificate", Provider = "Google", Level = "Intermediate", Url = "https://www.tensorflow.org/certificate" }
            };
        }

        return new List<CareerRoadmapCertificationDto>
        {
            new() { Name = "Microsoft Certified: Azure Developer Associate (AZ-204)", Provider = "Microsoft", Level = "Intermediate", Url = "https://learn.microsoft.com" },
            new() { Name = "Meta Front-End Developer Professional Certificate", Provider = "Meta / Coursera", Level = "Intermediate", Url = "https://www.coursera.org" },
            new() { Name = "Docker Certified Associate (DCA)", Provider = "Docker", Level = "Foundational", Url = "https://www.docker.com" }
        };
    }

    private static List<CareerRoadmapCourseDto> GenerateCourses(string targetRole, List<string> missingSkills)
    {
        return new List<CareerRoadmapCourseDto>
        {
            new() { Title = $"Ultimate {targetRole} Bootcamp: From Scratch to Production", Platform = "Udemy / Pluralsight", FocusArea = "Full Lifecycle Architecture", EstimatedHours = "45 hrs" },
            new() { Title = "Pragmatic System Design for Scalable Distributed Services", Platform = "Educative.io / Arpit Bhayani", FocusArea = "System Design & Architecture", EstimatedHours = "28 hrs" },
            new() { Title = "Mastering Modern Cloud Infrastructure & CI/CD Pipelines", Platform = "Cloud Academy / Linux Academy", FocusArea = "Cloud & DevOps", EstimatedHours = "32 hrs" },
            new() { Title = "Data Structures & Algorithmic Patterns for Technical Screens", Platform = "NeetCode / AlgoMonster", FocusArea = "Coding Interviews", EstimatedHours = "30 hrs" }
        };
    }

    private static List<CareerRoadmapProjectDto> GenerateProjects(string targetRole, List<string> missingSkills)
    {
        return new List<CareerRoadmapProjectDto>
        {
            new()
            {
                Title = "Enterprise Multi-Tenant SaaS with Clean Architecture",
                Difficulty = "Intermediate",
                Description = "A production-ready SaaS API with domain-driven design, tenant database isolation, JWT RBAC, Stripe billing, and background queues.",
                TechStack = new List<string> { ".NET 9", "React 19", "SQL Server", "Docker", "Redis" },
                KeyDeliverable = "Fully deployed live web demo, automated CI/CD pipeline, and comprehensive API documentation."
            },
            new()
            {
                Title = "High-Throughput Event Streaming & Analytics Engine",
                Difficulty = "Advanced",
                Description = "Distributed streaming service ingesting 10,000 events/second using Kafka/RabbitMQ, real-time aggregation, and websocket telemetry dashboards.",
                TechStack = new List<string> { "C# / Go", "Apache Kafka", "Redis Timeseries", "SignalR", "Docker" },
                KeyDeliverable = "Load test proof with k6 showing 99th percentile response time < 25ms under stress."
            },
            new()
            {
                Title = "AI-Powered Semantic Document Search & Intelligence",
                Difficulty = "Intermediate",
                Description = "Retrieval-Augmented Generation (RAG) system processing PDFs, generating embeddings, and querying vector indices with sub-second accuracy.",
                TechStack = new List<string> { "Python / C#", "OpenAI / Claude API", "Qdrant / Pinecone", "FastAPI" },
                KeyDeliverable = "GitHub repo with benchmark accuracy metrics and clean architecture diagrams."
            }
        };
    }

    private static List<string> GenerateInterviewTopics(string targetRole)
    {
        return new List<string>
        {
            "System Design: Designing Rate Limiters, Distributed Caching, and Message Brokers",
            "Concurrency & Threading: Thread Pools, Deadlock Avoidance, and Async/Await Internals",
            "Database Optimization: Indexing Strategies, Execution Plans, and Isolation Levels",
            "Microservices: Saga Pattern, Eventual Consistency, and Circuit Breakers (Polly)",
            "Data Structures: Dynamic Programming, Graph Traversals, and Heap Priority Queues",
            "Behavioral & Leadership: Driving Technical Consensus and Resolving Production Outages"
        };
    }

    private static string GenerateJobStrategy(string careerStatus, string targetRole, int expYears)
    {
        if (careerStatus == "Student" || careerStatus == "Fresher")
        {
            return $"Focus heavily on public GitHub repositories with live deployed demos. Highlight verifiable academic capstones and open-source contributions. Target Associate / Graduate {targetRole} postings with strong mentorship environments and utilize university referral networks.";
        }
        if (careerStatus == "CareerTransition")
        {
            return $"Frame your prior professional experience as domain knowledge and leadership leverage. Highlight software engineering velocity through 2 high-impact enterprise capstones. Tailor your resume to emphasize transferable analytical and stakeholder management strengths alongside modern tech stack mastery.";
        }

        return $"Target Mid-to-Senior {targetRole} bands. Emphasize scale, architectural ownership, and measurable business metrics ($ saved, latency reduced, velocity increased). Leverage warm LinkedIn outreach to Engineering Managers and secure internal referrals before direct cold submissions.";
    }

    private async Task<CareerRoadmapDto> MapToDtoAsync(CareerRoadmap r, CancellationToken ct)
    {
        var currentSkills = SafeDeserialize<List<string>>(r.CurrentSkillsJson);
        var missingSkills = SafeDeserialize<List<string>>(r.MissingSkillsJson);
        var requiredTech = SafeDeserialize<List<string>>(r.RequiredTechStackJson);
        var certs = SafeDeserialize<List<CareerRoadmapCertificationDto>>(r.RecommendedCertificationsJson);
        var courses = SafeDeserialize<List<CareerRoadmapCourseDto>>(r.RecommendedCoursesJson);
        var projects = SafeDeserialize<List<CareerRoadmapProjectDto>>(r.RecommendedProjectsJson);
        var interviewTopics = SafeDeserialize<List<string>>(r.InterviewTopicsJson);

        var phaseDtos = (r.Phases ?? new List<CareerRoadmapPhase>())
            .OrderBy(p => p.PhaseNumber)
            .Select(p => new CareerRoadmapPhaseDto
            {
                Id = p.Id,
                PhaseNumber = p.PhaseNumber,
                Title = p.Title,
                Duration = p.Duration,
                Description = p.Description,
                MilestoneGoal = p.MilestoneGoal,
                IsCompleted = p.IsCompleted,
                ProgressPercent = p.ProgressPercent,
                Tasks = SafeDeserialize<List<CareerRoadmapTaskItemDto>>(p.TasksJson),
                Projects = SafeDeserialize<List<string>>(p.ProjectsJson),
                Topics = SafeDeserialize<List<string>>(p.TopicsJson)
            }).ToList();

        // Matching Jobs
        var jobs = await GetMatchingJobsForRoadmapAsync(r.Id, r.UserId, ct);

        return new CareerRoadmapDto
        {
            Id = r.Id,
            Title = r.Title,
            CurrentRole = r.CurrentRole,
            TargetRole = r.TargetRole,
            CareerStatus = r.CareerStatus,
            ExperienceYears = r.ExperienceYears,
            EducationLevel = r.EducationLevel,
            PreferredIndustry = r.PreferredIndustry,
            CurrentSalaryInr = r.CurrentSalaryInr,
            ExpectedSalaryInr = r.ExpectedSalaryInr,
            DailyHoursAvailable = r.DailyHoursAvailable,
            TotalDurationMonths = r.TotalDurationMonths,
            OverallProgressPercent = r.OverallProgressPercent,
            JobReadinessScore = r.JobReadinessScore,
            CurrentPhaseNumber = r.CurrentPhaseNumber,
            CurrentSkills = currentSkills,
            MissingSkills = missingSkills,
            RequiredTechStack = requiredTech,
            RecommendedCertifications = certs,
            RecommendedCourses = courses,
            RecommendedProjects = projects,
            InterviewTopics = interviewTopics,
            JobStrategy = r.JobStrategy,
            NextPriorityAction = r.NextPriorityAction,
            IsActive = r.IsActive,
            CreatedAt = r.CreatedAt,
            Phases = phaseDtos,
            RecommendedJobs = jobs
        };
    }

    private static T SafeDeserialize<T>(string? json) where T : new()
    {
        if (string.IsNullOrWhiteSpace(json)) return new T();
        try
        {
            return JsonSerializer.Deserialize<T>(json, JsonOpts) ?? new T();
        }
        catch
        {
            return new T();
        }
    }
}
