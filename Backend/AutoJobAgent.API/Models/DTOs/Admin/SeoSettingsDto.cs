namespace AutoJobAgent.Application.DTOs.Admin;

public class SeoSettingsDto
{
    // 1. Global Meta Tags
    public string SiteTitle { get; set; } = "AutoJobAgent - AI Automation Engine & Smart Job Discovery";
    public string TitleTemplate { get; set; } = "%title% | AutoJobAgent - Enterprise AI Recruitment";
    public string MetaDescription { get; set; } = "Automate your tech job search across 11 Indian platforms including Indeed, LinkedIn, Naukri, Apna & WorkIndia. Ranked by AI resume compatibility.";
    public string MetaKeywords { get; set; } = "job search, AI resume builder, automated job apply, tech jobs India, naukri automation, linkedin easy apply, remote software engineer jobs";
    public string CanonicalBaseUrl { get; set; } = "https://autojobagent.com";
    public string AuthorName { get; set; } = "Subrata Roy";
    public string RobotsDirective { get; set; } = "index, follow"; // e.g. "index, follow", "noindex, nofollow"
    public string LanguageCode { get; set; } = "en_IN";

    // 2. Open Graph (Social Sharing)
    public string OgTitle { get; set; } = "AutoJobAgent - 1-Click AI Job Discovery & Automation Engine";
    public string OgDescription { get; set; } = "Live opportunities aggregated across verified Indian tech platforms with AI resume scoring and 1-click Quick Apply.";
    public string OgImage { get; set; } = "https://autojobagent.com/og-banner.png";
    public string OgType { get; set; } = "website";
    public string OgSiteName { get; set; } = "AutoJobAgent";

    // 3. Twitter Card
    public string TwitterCard { get; set; } = "summary_large_image";
    public string TwitterSite { get; set; } = "@AutoJobAgent";
    public string TwitterCreator { get; set; } = "@SubrataRoy";
    public string TwitterImage { get; set; } = "https://autojobagent.com/og-banner.png";

    // 4. Search Engine Verification
    public string GoogleSiteVerification { get; set; } = "google_verify_demo_token_6ca81fef";
    public string BingSiteVerification { get; set; } = "msvalidate_demo_token_98fa20";
    public string YandexVerification { get; set; } = "";
    public string BaiduVerification { get; set; } = "";

    // 5. Analytics & Tag Management
    public string GoogleAnalyticsId { get; set; } = "G-DEMO123456";
    public string GoogleTagManagerId { get; set; } = "GTM-DEMO789";

    // 6. Robots.txt
    public string RobotsTxtContent { get; set; } = @"User-agent: *
Allow: /
Allow: /jobs
Allow: /jobs/*
Allow: /login
Allow: /register

Disallow: /admin
Disallow: /admin/*
Disallow: /api/*

Sitemap: https://autojobagent.com/sitemap.xml";

    // 7. XML Sitemap Directives
    public bool EnableSitemap { get; set; } = true;
    public bool IncludeJobsInSitemap { get; set; } = true;
    public bool IncludePreparationsInSitemap { get; set; } = true;
    public string SitemapChangeFrequency { get; set; } = "daily";
    public double SitemapDefaultPriority { get; set; } = 0.8;

    // 8. Schema.org Structured Data
    public bool EnableJobPostingSchema { get; set; } = true;
    public bool EnableOrganizationSchema { get; set; } = true;
    public bool EnableFaqSchema { get; set; } = true;
    public string OrganizationName { get; set; } = "AutoJobAgent Technologies Pvt. Ltd.";
    public string OrganizationLogo { get; set; } = "https://autojobagent.com/logo.png";
    public string SocialProfiles { get; set; } = "https://www.linkedin.com/in/subrata-roy4\nhttps://github.com/subrata-roy";

    // 9. Route-Specific Meta Overrides
    public List<PageMetaOverrideDto> PageOverrides { get; set; } = new()
    {
        new PageMetaOverrideDto
        {
            RoutePath = "/",
            PageTitle = "AutoJobAgent | AI Automation Engine & Smart Job Discovery",
            MetaDescription = "Discover and apply to top Indian tech opportunities with AI resume compatibility scoring.",
            Keywords = "AI recruitment, job discovery, tech jobs",
            CanonicalUrl = "https://autojobagent.com/"
        },
        new PageMetaOverrideDto
        {
            RoutePath = "/jobs",
            PageTitle = "Discover Opportunities | Multi-Platform Tech Job Feed",
            MetaDescription = "Explore 70+ live verified tech job openings across LinkedIn, Indeed, Naukri, WorkIndia, and Apna.",
            Keywords = "software engineer jobs, .NET developer, cloud architect, remote jobs india",
            CanonicalUrl = "https://autojobagent.com/jobs"
        },
        new PageMetaOverrideDto
        {
            RoutePath = "/automation",
            PageTitle = "AI Application Automation Engine | AutoJobAgent",
            MetaDescription = "Run background autonomous dispatch to submit job applications seamlessly with custom cover letters.",
            Keywords = "job application bot, automated job application, quick apply automation",
            CanonicalUrl = "https://autojobagent.com/automation"
        }
    };
}

public class PageMetaOverrideDto
{
    public string RoutePath { get; set; } = "";
    public string PageTitle { get; set; } = "";
    public string MetaDescription { get; set; } = "";
    public string Keywords { get; set; } = "";
    public string CanonicalUrl { get; set; } = "";
}

public class SeoAuditResultDto
{
    public int OverallScore { get; set; } = 94; // 0 - 100
    public List<SeoAuditCheckDto> Checks { get; set; } = new();
    public int TotalIndexedUrls { get; set; }
    public DateTime LastSitemapGenerationUtc { get; set; }
}

public class SeoAuditCheckDto
{
    public string Category { get; set; } = "";
    public string Title { get; set; } = "";
    public string Status { get; set; } = "Pass"; // "Pass", "Warning", "Fail"
    public string Message { get; set; } = "";
}

