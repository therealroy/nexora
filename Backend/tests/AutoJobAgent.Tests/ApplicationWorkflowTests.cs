using AutoJobAgent.Application.DTOs.Application;
using AutoJobAgent.Application.Interfaces;
using Moq;
using Xunit;

namespace AutoJobAgent.Tests;

public class ApplicationWorkflowTests
{
    private readonly Mock<IApiService> _apiServiceMock;

    public ApplicationWorkflowTests()
    {
        _apiServiceMock = new Mock<IApiService>();
    }

    [Fact]
    public async Task CreateApplicationAsync_ValidRequest_ReturnsApplicationResponse()
    {
        // Arrange
        var jobId = Guid.NewGuid();
        var request = new CreateApplicationRequest
        {
            JOB_ID = jobId,
            SUBMISSION_MODE = 1,
            NOTES = "Looks like a great fit"
        };

        var expectedResponse = new ApplicationResponse
        {
            APPLICATION_ID = Guid.NewGuid(),
            JOB_ID = jobId,
            JOB_TITLE = ".NET Architect",
            COMPANY_NAME = "Tech Corp",
            LOCATION = "Kolkata",
            STATUS = 2,
            SUBMISSION_MODE = 1,
            MATCH_SCORE = 75.0,
            NOTES = "Looks like a great fit",
            CREATED_AT = DateTime.UtcNow
        };

        _apiServiceMock.Setup(s => s.CreateApplicationAsync("user-123", request))
            .ReturnsAsync(expectedResponse);

        // Act
        var response = await _apiServiceMock.Object.CreateApplicationAsync("user-123", request);

        // Assert
        Assert.NotNull(response);
        Assert.Equal(jobId, response.JOB_ID);
        Assert.Equal(2, response.STATUS);
        Assert.Equal(".NET Architect", response.JOB_TITLE);
    }
}
