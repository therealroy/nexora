using AutoJobAgent.Domain.Entities;
using AutoJobAgent.Domain.Enums;
using AutoJobAgent.Infrastructure.AI;
using Microsoft.Extensions.Logging;
using Moq;
using Xunit;

namespace AutoJobAgent.Tests;

public class JobMatchingTests
{
    private readonly AIJobMatchingService _matchingService;

    public JobMatchingTests()
    {
        var loggerMock = new Mock<ILogger<AIJobMatchingService>>();
        _matchingService = new AIJobMatchingService(loggerMock.Object);
    }

    [Fact]
    public async Task MatchJobAsync_MatchingSkillsAndExperience_CalculatesHighMatchScore()
    {
        // Arrange
        var profile = new UserProfile
        {
            UserId = "user-123",
            FullName = "Matching Candidate",
            Email = "matching@example.com",
            TotalExperienceYears = 4,
            CurrentLocation = "Bangalore",
            UserSkills = new List<UserSkill>
            {
                new UserSkill { Skill = new Skill { Name = "C#" } },
                new UserSkill { Skill = new Skill { Name = "ASP.NET Core" } },
                new UserSkill { Skill = new Skill { Name = "SQL Server" } }
            },
            UserLocations = new List<UserLocation>
            {
                new UserLocation { Location = new Location { City = "Bangalore", State = "Karnataka" } }
            },
            JobPreference = new JobPreference
            {
                MinimumExperience = 2,
                MaximumExperience = 6,
                PreferredWorkModes = WorkMode.Hybrid
            }
        };

        var job = new Job
        {
            ExternalJobId = "JOB-101",
            JobTitle = "Senior C# Backend Developer",
            Description = "Looking for strong C# and ASP.NET Core developer.",
            Location = "Bangalore",
            WorkMode = WorkMode.Hybrid,
            MinimumExperience = 3,
            MaximumExperience = 6,
            RequiredSkillsText = "C#, ASP.NET Core",
            JobUrl = "https://example.com/job/101"
        };

        // Act
        var result = await _matchingService.MatchJobAsync(profile, job);

        // Assert
        Assert.NotNull(result);
        Assert.True(result.MATCH_SCORE >= 70.0, $"Expected match score >= 70% but got {result.MATCH_SCORE}%");
        Assert.True(result.IS_EXPERIENCE_COMPATIBLE);
        Assert.True(result.IS_LOCATION_COMPATIBLE);
        Assert.True(result.IS_WORK_MODE_COMPATIBLE);
    }
}
