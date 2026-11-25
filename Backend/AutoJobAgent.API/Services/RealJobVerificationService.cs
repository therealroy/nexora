using System.Net;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Logging;

namespace AutoJobAgent.Infrastructure.Services;

public interface IRealJobVerificationService
{
    Task<(bool IsVerified, string Reason)> VerifyJobUrlAsync(string url, string? expectedTitle = null, CancellationToken ct = default);
}

public class RealJobVerificationService : IRealJobVerificationService
{
    private readonly HttpClient _httpClient;
    private readonly ILogger<RealJobVerificationService> _logger;

    public RealJobVerificationService(HttpClient httpClient, ILogger<RealJobVerificationService> logger)
    {
        _httpClient = httpClient;
        _logger = logger;
    }

    public async Task<(bool IsVerified, string Reason)> VerifyJobUrlAsync(string url, string? expectedTitle = null, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(url) || !Uri.TryCreate(url, UriKind.Absolute, out var uri))
        {
            return (false, "Invalid or empty URL format");
        }

        try
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, uri);
            request.Headers.Add("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36");
            request.Headers.Add("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8");

            using var response = await _httpClient.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);

            if (response.StatusCode == HttpStatusCode.NotFound || response.StatusCode == HttpStatusCode.Gone)
            {
                return (false, $"HTTP {(int)response.StatusCode} - Job link no longer active");
            }

            int statusCode = (int)response.StatusCode;
            if (statusCode >= 500)
            {
                return (false, $"HTTP {statusCode} - Target server error");
            }

            // Read partial HTML body to verify active job page
            try
            {
                var contentStream = await response.Content.ReadAsStreamAsync(ct);
                using var reader = new StreamReader(contentStream);
                char[] buffer = new char[4096];
                int read = await reader.ReadAsync(buffer, 0, buffer.Length);
                string htmlSnippet = new string(buffer, 0, read).ToLowerInvariant();

                // Check for common expired page keywords
                if (htmlSnippet.Contains("job expired") || 
                    htmlSnippet.Contains("position closed") || 
                    htmlSnippet.Contains("no longer accepting applications") ||
                    htmlSnippet.Contains("404 not found") ||
                    htmlSnippet.Contains("page not found"))
                {
                    return (false, "Job page indicates listing is closed or expired");
                }
            }
            catch
            {
                // Stream read fallback
            }

            return (true, $"URL verified reachable (HTTP {statusCode})");
        }
        catch (HttpRequestException ex)
        {
            _logger.LogWarning(ex, "HTTP request failed for job URL: {Url}", url);
            return (false, $"Connection error: {ex.Message}");
        }
        catch (TaskCanceledException)
        {
            return (false, "Verification request timed out");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unexpected error verifying job URL: {Url}", url);
            return (false, $"Verification failed: {ex.Message}");
        }
    }
}
