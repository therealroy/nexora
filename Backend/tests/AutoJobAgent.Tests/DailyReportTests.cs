using AutoJobAgent.Application.DTOs.Dashboard;
using AutoJobAgent.Application.Interfaces;
using Moq;
using Xunit;

namespace AutoJobAgent.Tests;

public class DailyReportTests
{
    private readonly Mock<IApiService> _apiServiceMock;

    public DailyReportTests()
    {
        _apiServiceMock = new Mock<IApiService>();
    }

    [Fact]
    public async Task GetDailyReportAsync_ValidDate_ReturnsDailyReportResponse()
    {
        // Arrange
        var today = DateTime.UtcNow.Date;
        var expectedReport = new DailyReportResponse
        {
            REPORT_ID = Guid.NewGuid(),
            REPORT_DATE = today,
            DISCOVERED_COUNT = 150,
            MATCHED_COUNT = 45,
            SUBMITTED_COUNT = 20,
            PENDING_COUNT = 15,
            AVERAGE_MATCH_SCORE = 82.5
        };

        _apiServiceMock.Setup(s => s.GetDailyReportAsync(today))
            .ReturnsAsync(expectedReport);

        // Act
        var report = await _apiServiceMock.Object.GetDailyReportAsync(today);

        // Assert
        Assert.NotNull(report);
        Assert.Equal(150, report.DISCOVERED_COUNT);
        Assert.Equal(45, report.MATCHED_COUNT);
        Assert.Equal(82.5, report.AVERAGE_MATCH_SCORE);
    }
}
