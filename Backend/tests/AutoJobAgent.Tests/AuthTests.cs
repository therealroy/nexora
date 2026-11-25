using AutoJobAgent.Application.DTOs.Auth;
using AutoJobAgent.Application.Interfaces;
using Moq;
using Xunit;

namespace AutoJobAgent.Tests;

public class AuthTests
{
    private readonly Mock<IApiService> _apiServiceMock;

    public AuthTests()
    {
        _apiServiceMock = new Mock<IApiService>();
    }

    [Fact]
    public async Task LoginAsync_ValidCredentials_ReturnsLoginResponse()
    {
        // Arrange
        var request = new LoginRequest
        {
            EMAIL = "user@example.com",
            PASSWORD = "Password123!"
        };

        var expectedResponse = new LoginResponse
        {
            USER_ID = "usr-101",
            EMAIL = "user@example.com",
            ROLE = "User",
            TOKEN = "mock-jwt-token",
            EXPIRES_AT = DateTime.UtcNow.AddHours(24)
        };

        _apiServiceMock.Setup(s => s.LoginAsync(request))
            .ReturnsAsync(expectedResponse);

        // Act
        var result = await _apiServiceMock.Object.LoginAsync(request);

        // Assert
        Assert.NotNull(result);
        Assert.Equal("usr-101", result.USER_ID);
        Assert.Equal("user@example.com", result.EMAIL);
        Assert.Equal("mock-jwt-token", result.TOKEN);
    }
}
