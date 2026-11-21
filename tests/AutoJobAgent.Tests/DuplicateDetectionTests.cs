using AutoJobAgent.Domain.Entities;
using AutoJobAgent.Infrastructure.Persistence;
using AutoJobAgent.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Moq;
using Xunit;

namespace AutoJobAgent.Tests;

public class DuplicateDetectionTests
{
    private readonly ApplicationDbContext _dbContext;
    private readonly DuplicateDetectionService _duplicateService;

    public DuplicateDetectionTests()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;

        _dbContext = new ApplicationDbContext(options);
        var loggerMock = new Mock<ILogger<DuplicateDetectionService>>();
        _duplicateService = new DuplicateDetectionService(_dbContext, loggerMock.Object);
    }

    [Fact]
    public async Task IsDuplicateJobAsync_SameExternalJobIdAndSource_ReturnsTrue()
    {
        // Arrange
        var sourceId = Guid.NewGuid();
        var companyId = Guid.NewGuid();

        var existingJob = new Job
        {
            ExternalJobId = "EXT-555",
            SourceId = sourceId,
            CompanyId = companyId,
            JobTitle = "Backend Dev",
            Description = "Desc",
            Location = "Remote",
            JobUrl = "https://jobs.com/555"
        };

        _dbContext.Jobs.Add(existingJob);
        await _dbContext.SaveChangesAsync();

        var candidateJob = new Job
        {
            ExternalJobId = "EXT-555",
            SourceId = sourceId,
            CompanyId = companyId,
            JobTitle = "Backend Dev",
            Description = "Desc",
            Location = "Remote",
            JobUrl = "https://jobs.com/555"
        };

        // Act
        bool isDuplicate = await _duplicateService.IsDuplicateJobAsync(candidateJob);

        // Assert
        Assert.True(isDuplicate);
    }
}
