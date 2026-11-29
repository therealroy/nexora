export interface PageMetaOverride {
  routePath: string;
  pageTitle: string;
  metaDescription: string;
  keywords: string;
  canonicalUrl: string;
}

export interface SeoSettings {
  // Global Meta
  siteTitle: string;
  titleTemplate: string;
  metaDescription: string;
  metaKeywords: string;
  canonicalBaseUrl: string;
  authorName: string;
  robotsDirective: string;
  languageCode: string;

  // Open Graph
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogType: string;
  ogSiteName: string;

  // Twitter
  twitterCard: string;
  twitterSite: string;
  twitterCreator: string;
  twitterImage: string;

  // Webmaster Verification
  googleSiteVerification: string;
  bingSiteVerification: string;
  yandexVerification: string;
  baiduVerification: string;

  // Analytics
  googleAnalyticsId: string;
  googleTagManagerId: string;

  // Robots.txt
  robotsTxtContent: string;

  // XML Sitemap
  enableSitemap: boolean;
  includeJobsInSitemap: boolean;
  includePreparationsInSitemap: boolean;
  sitemapChangeFrequency: string;
  sitemapDefaultPriority: number;

  // Schema.org Structured Data
  enableJobPostingSchema: boolean;
  enableOrganizationSchema: boolean;
  enableFaqSchema: boolean;
  organizationName: string;
  organizationLogo: string;
  socialProfiles: string;

  // Page Overrides
  pageOverrides: PageMetaOverride[];
}

export interface SeoAuditCheck {
  category: string;
  title: string;
  status: 'Pass' | 'Warning' | 'Fail';
  message: string;
}

export interface SeoAuditResult {
  overallScore: number;
  checks: SeoAuditCheck[];
  totalIndexedUrls: number;
  lastSitemapGenerationUtc: string;
}

export const normalizeSeoSettings = (raw: any): SeoSettings => {
  if (!raw) {
    return {
      siteTitle: 'NEXORA AI - Intelligent Career Ecosystem & Smart Job Discovery',
      titleTemplate: '%title% | NEXORA AI - Intelligent Career Ecosystem',
      metaDescription: 'Automate your tech job search across 11 Indian platforms including Indeed, LinkedIn, Naukri, Apna & WorkIndia. Ranked by AI resume compatibility.',
      metaKeywords: 'job search, AI resume builder, automated job apply, tech jobs India, naukri automation, linkedin easy apply, remote software engineer jobs',
      canonicalBaseUrl: 'https://nexora.winpritam.dev',
      authorName: 'Subrata Roy',
      robotsDirective: 'index, follow',
      languageCode: 'en_IN',
      ogTitle: 'NEXORA AI - 1-Click AI Job Discovery & Intelligent Career Ecosystem',
      ogDescription: 'Live opportunities aggregated across verified Indian tech platforms with AI resume scoring and 1-click Quick Apply.',
      ogImage: 'https://nexora.winpritam.dev/og-banner.png',
      ogType: 'website',
      ogSiteName: 'NEXORA AI',
      twitterCard: 'summary_large_image',
      twitterSite: '@NexoraAI',
      twitterCreator: '@SubrataRoy',
      twitterImage: 'https://nexora.winpritam.dev/og-banner.png',
      googleSiteVerification: 'google_verify_demo_token_6ca81fef',
      bingSiteVerification: 'msvalidate_demo_token_98fa20',
      yandexVerification: '',
      baiduVerification: '',
      googleAnalyticsId: 'G-DEMO123456',
      googleTagManagerId: 'GTM-DEMO789',
      robotsTxtContent: `User-agent: *\nAllow: /\nAllow: /jobs\nAllow: /jobs/*\nDisallow: /admin\nDisallow: /admin/*\nDisallow: /api/*\n\nSitemap: https://nexora.winpritam.dev/sitemap.xml`,
      enableSitemap: true,
      includeJobsInSitemap: true,
      includePreparationsInSitemap: true,
      sitemapChangeFrequency: 'daily',
      sitemapDefaultPriority: 0.8,
      enableJobPostingSchema: true,
      enableOrganizationSchema: true,
      enableFaqSchema: true,
      organizationName: 'NEXORA AI Technologies Pvt. Ltd.',
      organizationLogo: 'https://nexora.winpritam.dev/logo.png',
      socialProfiles: 'https://www.linkedin.com/in/subrata-roy4\nhttps://github.com/subrata-roy',
      pageOverrides: []
    };
  }

  const overrides = (raw.PageOverrides || raw.pageOverrides || []).map((o: any) => ({
    routePath: o.RoutePath || o.routePath || '',
    pageTitle: o.PageTitle || o.pageTitle || '',
    metaDescription: o.MetaDescription || o.metaDescription || '',
    keywords: o.Keywords || o.keywords || '',
    canonicalUrl: o.CanonicalUrl || o.canonicalUrl || ''
  }));

  return {
    siteTitle: raw.SiteTitle ?? raw.siteTitle ?? '',
    titleTemplate: raw.TitleTemplate ?? raw.titleTemplate ?? '%title% | NEXORA AI',
    metaDescription: raw.MetaDescription ?? raw.metaDescription ?? '',
    metaKeywords: raw.MetaKeywords ?? raw.metaKeywords ?? '',
    canonicalBaseUrl: raw.CanonicalBaseUrl ?? raw.canonicalBaseUrl ?? 'https://nexora.winpritam.dev',
    authorName: raw.AuthorName ?? raw.authorName ?? 'Subrata Roy',
    robotsDirective: raw.RobotsDirective ?? raw.robotsDirective ?? 'index, follow',
    languageCode: raw.LanguageCode ?? raw.languageCode ?? 'en_IN',
    ogTitle: raw.OgTitle ?? raw.ogTitle ?? '',
    ogDescription: raw.OgDescription ?? raw.ogDescription ?? '',
    ogImage: raw.OgImage ?? raw.ogImage ?? '',
    ogType: raw.OgType ?? raw.ogType ?? 'website',
    ogSiteName: raw.OgSiteName ?? raw.ogSiteName ?? 'NEXORA AI',
    twitterCard: raw.TwitterCard ?? raw.twitterCard ?? 'summary_large_image',
    twitterSite: raw.TwitterSite ?? raw.twitterSite ?? '',
    twitterCreator: raw.TwitterCreator ?? raw.twitterCreator ?? '',
    twitterImage: raw.TwitterImage ?? raw.twitterImage ?? '',
    googleSiteVerification: raw.GoogleSiteVerification ?? raw.googleSiteVerification ?? '',
    bingSiteVerification: raw.BingSiteVerification ?? raw.bingSiteVerification ?? '',
    yandexVerification: raw.YandexVerification ?? raw.yandexVerification ?? '',
    baiduVerification: raw.BaiduVerification ?? raw.baiduVerification ?? '',
    googleAnalyticsId: raw.GoogleAnalyticsId ?? raw.googleAnalyticsId ?? '',
    googleTagManagerId: raw.GoogleTagManagerId ?? raw.googleTagManagerId ?? '',
    robotsTxtContent: raw.RobotsTxtContent ?? raw.robotsTxtContent ?? '',
    enableSitemap: raw.EnableSitemap ?? raw.enableSitemap ?? true,
    includeJobsInSitemap: raw.IncludeJobsInSitemap ?? raw.includeJobsInSitemap ?? true,
    includePreparationsInSitemap: raw.IncludePreparationsInSitemap ?? raw.includePreparationsInSitemap ?? true,
    sitemapChangeFrequency: raw.SitemapChangeFrequency ?? raw.sitemapChangeFrequency ?? 'daily',
    sitemapDefaultPriority: raw.SitemapDefaultPriority ?? raw.sitemapDefaultPriority ?? 0.8,
    enableJobPostingSchema: raw.EnableJobPostingSchema ?? raw.enableJobPostingSchema ?? true,
    enableOrganizationSchema: raw.EnableOrganizationSchema ?? raw.enableOrganizationSchema ?? true,
    enableFaqSchema: raw.EnableFaqSchema ?? raw.enableFaqSchema ?? true,
    organizationName: raw.OrganizationName ?? raw.organizationName ?? '',
    organizationLogo: raw.OrganizationLogo ?? raw.organizationLogo ?? '',
    socialProfiles: raw.SocialProfiles ?? raw.socialProfiles ?? '',
    pageOverrides: overrides
  };
};

export const normalizeSeoAudit = (raw: any): SeoAuditResult => {
  if (!raw) {
    return {
      overallScore: 94,
      checks: [],
      totalIndexedUrls: 76,
      lastSitemapGenerationUtc: new Date().toISOString()
    };
  }

  const checks = (raw.Checks || raw.checks || []).map((c: any) => ({
    category: c.Category || c.category || '',
    title: c.Title || c.title || '',
    status: c.Status || c.status || 'Pass',
    message: c.Message || c.message || ''
  }));

  return {
    overallScore: raw.OverallScore ?? raw.overallScore ?? 90,
    checks,
    totalIndexedUrls: raw.TotalIndexedUrls ?? raw.totalIndexedUrls ?? 70,
    lastSitemapGenerationUtc: raw.LastSitemapGenerationUtc ?? raw.lastSitemapGenerationUtc ?? new Date().toISOString()
  };
};

