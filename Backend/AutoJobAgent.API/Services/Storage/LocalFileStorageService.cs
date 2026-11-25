using AutoJobAgent.Application.Common;
using AutoJobAgent.Application.Interfaces;
using Microsoft.Extensions.Configuration;

namespace AutoJobAgent.Infrastructure.Storage;

public class LocalFileStorageService : IFileStorageService
{
    private readonly string _storageFolder;

    public LocalFileStorageService(IConfiguration configuration)
    {
        var basePath = configuration["Storage:LocalDirectory"] ?? Path.Combine(Directory.GetCurrentDirectory(), "App_Data", "Storage", "Resumes");
        _storageFolder = basePath;
        if (!Directory.Exists(_storageFolder))
        {
            Directory.CreateDirectory(_storageFolder);
        }
    }

    public async Task<string> SaveFileAsync(byte[] content, string fileName, CancellationToken ct = default)
    {
        ValidateResumeFile(fileName, content);
        var uniqueFileName = $"{Guid.NewGuid()}_{Path.GetFileName(fileName)}";
        var filePath = Path.Combine(_storageFolder, uniqueFileName);

        await File.WriteAllBytesAsync(filePath, content, ct);
        return filePath;
    }

    public async Task<string> SaveUserResumeFileAsync(Guid userId, Guid resumeId, byte[] content, string fileName, CancellationToken ct = default)
    {
        ValidateResumeFile(fileName, content);

        var userFolder = Path.Combine(_storageFolder, userId.ToString(), resumeId.ToString());
        if (!Directory.Exists(userFolder))
        {
            Directory.CreateDirectory(userFolder);
        }

        var safeFileName = Path.GetFileName(fileName);
        var filePath = Path.Combine(userFolder, safeFileName);

        await File.WriteAllBytesAsync(filePath, content, ct);
        return filePath;
    }

    public async Task<byte[]> GetFileAsync(string filePath, CancellationToken ct = default)
    {
        if (!File.Exists(filePath))
        {
            throw new CustomExceptions.NotFoundException("The requested file was not found.");
        }

        return await File.ReadAllBytesAsync(filePath, ct);
    }

    public Task DeleteFileAsync(string filePath, CancellationToken ct = default)
    {
        if (File.Exists(filePath))
        {
            File.Delete(filePath);
        }
        return Task.CompletedTask;
    }

    private static void ValidateResumeFile(string fileName, byte[] content)
    {
        if (content == null || content.Length == 0)
        {
            throw new CustomExceptions.ValidationException("Resume file cannot be empty.");
        }

        if (content.Length > 10 * 1024 * 1024)
        {
            throw new CustomExceptions.ValidationException("Resume file exceeds maximum allowed size of 10MB.");
        }

        var ext = Path.GetExtension(fileName).ToLowerInvariant();
        var allowedExtensions = new[] { ".pdf", ".doc", ".docx", ".txt", ".md" };
        if (!allowedExtensions.Contains(ext))
        {
            throw new CustomExceptions.ValidationException("Only PDF, DOC, DOCX, TXT, and MD files are allowed.");
        }

        var forbiddenExtensions = new[] { ".exe", ".dll", ".bat", ".cmd", ".sh", ".js", ".vbs", ".ps1", ".msi" };
        if (forbiddenExtensions.Contains(ext))
        {
            throw new CustomExceptions.ValidationException("Arbitrary executable files are strictly prohibited.");
        }
    }
}
