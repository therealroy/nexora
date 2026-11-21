using AutoJobAgent.Infrastructure.AI;
using Microsoft.Extensions.Logging;
using Moq;
using Xunit;

namespace AutoJobAgent.Tests;

public class ResumeParserTests
{
    private readonly AIResumeParserService _parserService;

    public ResumeParserTests()
    {
        var loggerMock = new Mock<ILogger<AIResumeParserService>>();
        _parserService = new AIResumeParserService(loggerMock.Object);
    }

    [Fact]
    public async Task ParseResumeAsync_SampleResumeText_ExtractsStructuredData()
    {
        // Arrange
        var resumeText = @"
John Doe
Email: john.doe@example.com
Phone: +91-9876543210
Skills: C#, ASP.NET Core, SQL Server, Entity Framework, React
Experience:
Senior Software Engineer at Tech Solutions (2021 - Present)
Built scalable REST APIs using C# and .NET Core.
";

        // Act
        var result = await _parserService.ParseResumeAsync(resumeText, "John_Doe_CV.pdf");

        // Assert
        Assert.NotNull(result);
        Assert.Equal("John Doe", result.CANDIDATE_NAME);
        Assert.Equal("john.doe@example.com", result.EMAIL);
        Assert.Contains(result.SKILLS, s => s.SKILL_NAME.Equals("C#", StringComparison.OrdinalIgnoreCase));
        Assert.Contains(result.SKILLS, s => s.SKILL_NAME.Equals("ASP.NET Core", StringComparison.OrdinalIgnoreCase));
    }
}
