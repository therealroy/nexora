using System.Text;
using System.Text.Json;
using System.Xml.Linq;
using AutoJobAgent.Application.DTOs.Admin;
using AutoJobAgent.Application.Interfaces;
using AutoJobAgent.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Hosting;
using Serilog;

namespace AutoJobAgent.Infrastructure.Services;

public class SeoService : ISeoService
{
    private readonly ApplicationDbContext _db;
    private readonly IHostEnvironment _env;
    private readonly string _settingsFilePath;
    private static readonly SemaphoreSlim _fileLock = new(1, 1);

    public SeoService(ApplicationDbContext db, IHostEnvironment env)
    {
        _db = db;
        _env = env;
        _settingsFilePath = Path.Combine(env.ContentRootPath, "seo-settings.json");
    }

    public async Task<SeoSettingsDto> GetSeoSettingsAsync()
    {
        await _fileLock.WaitAsync();
        try
        {
            if (File.Exists(_settingsFilePath))
            {
                var json = await File.ReadAllTextAsync(_settingsFilePath);
                var settings = JsonSerializer.Deserialize<SeoSettingsDto>(json, new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true
                });

                if (settings != null) return settings;
            }

            var defaultSettings = new SeoSettingsDto();
            var serialized = JsonSerializer.Serialize(defaultSettings, new JsonSerializerOptions { WriteIndented = true });
            await File.WriteAllTextAsync(_settingsFilePath, serialized);
            return defaultSettings;
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Failed to read seo-settings.json, falling back to defaults.");
            return new SeoSettingsDto();
        }
        finally
        {
            _fileLock.Release();
        }
    }

    public async Task<bool> SaveSeoSettingsAsync(SeoSettingsDto settings)
    {
        await _fileLock.WaitAsync();
        try
        {
            var json = JsonSerializer.Serialize(settings, new JsonSerializerOptions { WriteIndented = true });
            await File.WriteAllTextAsync(_settingsFilePath, json);
            return true;
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Failed to save seo-settings.json");
            return false;
        }
        finally
        {
            _fileLock.Release();
        }
    }

    public async Task<string> GenerateXmlSitemapAsync()
    {
        var settings = await GetSeoSettingsAsync();
        var baseUrl = (settings.CanonicalBaseUrl ?? "https://autojobagent.com").TrimEnd('/');

        XNamespace ns = "http://www.sitemaps.org/schemas/sitemap/0.9";
        var urlset = new XElement(ns + "urlset");

        // 1. Static Key Pages
        var staticPages = new List<(string path, double priority, string freq)>
        {
            ("", 1.0, "daily"),
            ("/jobs", 0.9, "hourly"),
            ("/automation", 0.8, "weekly"),
            ("/login", 0.5, "monthly"),
            ("/register", 0.6, "monthly")
        };

        foreach (var (path, priority, freq) in staticPages)
        {
            urlset.Add(new XElement(ns + "url",
                new XElement(ns + "loc", $"{baseUrl}{path}"),
                new XElement(ns + "lastmod", DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ssZ")),
                new XElement(ns + "changefreq", freq),
                new XElement(ns + "priority", priority.ToString("0.0"))
            ));
        }

        // 2. Dynamic Job Postings
        if (settings.IncludeJobsInSitemap)
        {
            try
            {
                var jobs = await _db.Jobs
                    .OrderByDescending(j => j.PostedDate)
                    .Take(500)
                    .Select(j => new { j.Id, j.PostedDate })
                    .ToListAsync();

                foreach (var job in jobs)
                {
                    var lastmod = job.PostedDate != default
                        ? job.PostedDate.ToString("yyyy-MM-ddTHH:mm:ssZ")
                        : DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ssZ");

                    urlset.Add(new XElement(ns + "url",
                        new XElement(ns + "loc", $"{baseUrl}/jobs/{job.Id}"),
                        new XElement(ns + "lastmod", lastmod),
                        new XElement(ns + "changefreq", settings.SitemapChangeFrequency ?? "daily"),
                        new XElement(ns + "priority", settings.SitemapDefaultPriority.ToString("0.0"))
                    ));
                }
            }
            catch (Exception ex)
            {
                Log.Warning(ex, "Failed to append dynamic jobs to XML sitemap.");
            }
        }

        // 3. Dynamic Job Preparation Packages
        if (settings.IncludePreparationsInSitemap)
        {
            try
            {
                var packages = await _db.JobPreparationPackages
                    .Where(p => p.IsActive && !p.IsDraft)
                    .Select(p => new { p.Id, p.TargetJobId })
                    .ToListAsync();

                foreach (var pkg in packages)
                {
                    var targetUrl = pkg.TargetJobId.HasValue
                        ? $"{baseUrl}/jobs/{pkg.TargetJobId}#preparation"
                        : $"{baseUrl}/preparations/{pkg.Id}";

                    urlset.Add(new XElement(ns + "url",
                        new XElement(ns + "loc", targetUrl),
                        new XElement(ns + "lastmod", DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ssZ")),
                        new XElement(ns + "changefreq", "weekly"),
                        new XElement(ns + "priority", "0.8")
                    ));
                }
            }
            catch (Exception ex)
            {
                Log.Warning(ex, "Failed to append preparation packages to XML sitemap.");
            }
        }

        var doc = new XDocument(new XDeclaration("1.0", "utf-8", "yes"), urlset);
        return doc.ToString();
    }

    public async Task<string> GetRobotsTxtAsync()
    {
        var settings = await GetSeoSettingsAsync();
        if (!string.IsNullOrWhiteSpace(settings.RobotsTxtContent))
        {
            return settings.RobotsTxtContent;
        }

        var baseUrl = (settings.CanonicalBaseUrl ?? "https://autojobagent.com").TrimEnd('/');
        return $"User-agent: *\nAllow: /\nAllow: /jobs\nAllow: /jobs/*\nDisallow: /admin\nDisallow: /admin/*\nDisallow: /api/*\n\nSitemap: {baseUrl}/sitemap.xml\n";
    }

    public async Task<SeoAuditResultDto> RunSeoAuditAsync()
    {
        var settings = await GetSeoSettingsAsync();
        var checks = new List<SeoAuditCheckDto>();
        int score = 100;

        // 1. Title Length
        if (string.IsNullOrWhiteSpace(settings.SiteTitle))
        {
            checks.Add(new SeoAuditCheckDto
            {
                Category = "Meta Tags",
                Title = "Site Title Defined",
                Status = "Fail",
                Message = "Missing primary site title. Search engines display titles in search snippets."
            });
            score -= 15;
        }
        else if (settings.SiteTitle.Length < 30 || settings.SiteTitle.Length > 65)
        {
            checks.Add(new SeoAuditCheckDto
            {
                Category = "Meta Tags",
                Title = "Site Title Optimal Length",
                Status = "Warning",
                Message = $"Current title is {settings.SiteTitle.Length} chars. Recommended length is between 50 and 60 characters."
            });
            score -= 5;
        }
        else
        {
            checks.Add(new SeoAuditCheckDto
            {
                Category = "Meta Tags",
                Title = "Site Title Optimization",
                Status = "Pass",
                Message = $"Title is {settings.SiteTitle.Length} characters (Optimal for Google SERP snippet display)."
            });
        }

        // 2. Meta Description Length
        if (string.IsNullOrWhiteSpace(settings.MetaDescription))
        {
            checks.Add(new SeoAuditCheckDto
            {
                Category = "Meta Tags",
                Title = "Meta Description",
                Status = "Fail",
                Message = "Meta description is empty. Search engines may generate random preview snippets."
            });
            score -= 15;
        }
        else if (settings.MetaDescription.Length < 100 || settings.MetaDescription.Length > 165)
        {
            checks.Add(new SeoAuditCheckDto
            {
                Category = "Meta Tags",
                Title = "Meta Description Length",
                Status = "Warning",
                Message = $"Current description is {settings.MetaDescription.Length} chars. Recommended length is 120 - 160 characters."
            });
            score -= 5;
        }
        else
        {
            checks.Add(new SeoAuditCheckDto
            {
                Category = "Meta Tags",
                Title = "Meta Description Optimization",
                Status = "Pass",
                Message = $"Description is {settings.MetaDescription.Length} characters (Well within Google desktop and mobile boundaries)."
            });
        }

        // 3. Open Graph Social Card
        if (!string.IsNullOrWhiteSpace(settings.OgImage) && settings.OgImage.StartsWith("http"))
        {
            checks.Add(new SeoAuditCheckDto
            {
                Category = "Social Sharing",
                Title = "Open Graph & Twitter Image",
                Status = "Pass",
                Message = "High-resolution social preview image configured for WhatsApp, LinkedIn, and Twitter."
            });
        }
        else
        {
            checks.Add(new SeoAuditCheckDto
            {
                Category = "Social Sharing",
                Title = "Open Graph & Twitter Image",
                Status = "Warning",
                Message = "No valid Open Graph preview image URL provided. Social links will not show image banners."
            });
            score -= 8;
        }

        // 4. Canonical Base URL
        if (!string.IsNullOrWhiteSpace(settings.CanonicalBaseUrl) && settings.CanonicalBaseUrl.StartsWith("https://"))
        {
            checks.Add(new SeoAuditCheckDto
            {
                Category = "Indexing & Crawling",
                Title = "Canonical Base URL & HTTPS",
                Status = "Pass",
                Message = "Canonical base URL is configured with HTTPS to prevent duplicate content penalties."
            });
        }
        else
        {
            checks.Add(new SeoAuditCheckDto
            {
                Category = "Indexing & Crawling",
                Title = "Canonical Base URL & HTTPS",
                Status = "Warning",
                Message = "Canonical base URL should start with secure https://."
            });
            score -= 5;
        }

        // 5. XML Sitemap Directives
        int jobCount = 0;
        try { jobCount = await _db.Jobs.CountAsync(); } catch { }
        checks.Add(new SeoAuditCheckDto
        {
            Category = "Indexing & Crawling",
            Title = "Dynamic XML Sitemap Generation",
            Status = settings.EnableSitemap ? "Pass" : "Fail",
            Message = settings.EnableSitemap
                ? $"Automated sitemap active at /sitemap.xml with {jobCount + 5} discoverable URLs."
                : "XML sitemap is disabled. Search engine crawlers will struggle discovering deep job listings."
        });
        if (!settings.EnableSitemap) score -= 15;

        // 6. Schema.org Rich Snippets
        if (settings.EnableJobPostingSchema)
        {
            checks.Add(new SeoAuditCheckDto
            {
                Category = "Structured Data",
                Title = "Google Jobs (JobPosting Schema.org)",
                Status = "Pass",
                Message = "JobPosting JSON-LD rich snippets enabled for automated Google for Jobs indexing."
            });
        }
        else
        {
            checks.Add(new SeoAuditCheckDto
            {
                Category = "Structured Data",
                Title = "Google Jobs (JobPosting Schema.org)",
                Status = "Warning",
                Message = "JobPosting schema is disabled. Job cards will miss high-visibility Google Jobs search cards."
            });
            score -= 10;
        }

        // 7. Search Console Verification
        if (!string.IsNullOrWhiteSpace(settings.GoogleSiteVerification))
        {
            checks.Add(new SeoAuditCheckDto
            {
                Category = "Search Console",
                Title = "Google Search Console Token",
                Status = "Pass",
                Message = "Google Webmaster verification token is configured for crawling diagnostics."
            });
        }
        else
        {
            checks.Add(new SeoAuditCheckDto
            {
                Category = "Search Console",
                Title = "Google Search Console Token",
                Status = "Warning",
                Message = "Google Search Console verification meta tag is empty."
            });
            score -= 5;
        }

        return new SeoAuditResultDto
        {
            OverallScore = Math.Clamp(score, 10, 100),
            Checks = checks,
            TotalIndexedUrls = jobCount + 6,
            LastSitemapGenerationUtc = DateTime.UtcNow
        };
    }
}

