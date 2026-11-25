export interface ProjectCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  iconName: string;
  displayOrder: number;
  isActive: boolean;
  projectCount: number;
}

export interface ProjectResource {
  id: string;
  projectId: string;
  resourceName: string;
  resourceType: string;
  fileUrl: string;
  fileSize: string;
  isPreviewAllowed: boolean;
  sortOrder: number;
}

export interface ProjectReview {
  id: string;
  projectId: string;
  userId: string;
  buyerName: string;
  rating: number;
  reviewText: string;
  createdAt: string;
}

export interface ProjectProduct {
  id: string;
  title: string;
  subtitle: string;
  shortDescription: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  sellerId?: string;
  sellerName: string;
  sellerEmail?: string;
  priceInInr: number;
  originalPriceInInr?: number;
  discountPercentage: number;
  isFree: boolean;
  badgeText: string;
  thumbnailUrl: string;
  demoVideoUrl: string;
  livePreviewUrl?: string;
  githubUrl?: string;
  licenseType: string;
  customLicenseDetails?: string;
  technologies: string;
  overviewDescription: string;
  featuresList: string;
  systemRequirements: string;
  deliverablesIncluded: string;
  difficultyLevel: string;
  zipFileUrl?: string;
  documentationUrl?: string;
  installationGuide?: string;
  databaseFileUrl?: string;
  screenshots: string[];
  rating: number;
  purchaseCount: number;
  viewCount: number;
  status: string; // 'Draft' | 'Pending Review' | 'Under Review' | 'Changes Requested' | 'Approved' | 'Rejected' | 'Published' | 'Suspended'
  adminFeedback?: string;
  isPublished: boolean;
  isFeatured: boolean;
  hasPurchased: boolean;
  isSeller: boolean;
  createdAt: string;
  resources: ProjectResource[];
  reviews: ProjectReview[];
  reviewCount: number;
}

export interface ProjectPaymentOrderResult {
  success: boolean;
  message: string;
  orderId: string;
  paymentSessionId: string;
  amount: number;
  currency: string;
  isFreeAccessGranted?: boolean;
}

export interface ProjectOrderAdmin {
  id: string;
  userId: string;
  userEmail: string;
  projectId: string;
  projectTitle: string;
  amountPaid: number;
  platformFee: number;
  sellerAmount: number;
  currency: string;
  paymentOrderId: string;
  paymentStatus: string;
  purchasedAt: string;
}

export interface SellerPayout {
  id: string;
  sellerId: string;
  sellerName: string;
  amount: number;
  payoutMethod: string;
  accountDetails: string;
  status: string; // 'Pending' | 'Approved' | 'Processed' | 'Rejected'
  adminNotes?: string;
  transactionReference?: string;
  requestedAt: string;
  processedAt?: string;
}

export interface SellerEarning {
  id: string;
  projectId: string;
  projectTitle: string;
  orderAmount: number;
  commissionPercent: number;
  platformFee: number;
  sellerAmount: number;
  createdAt: string;
}

export interface SellerDashboard {
  totalProjectsSubmitted: number;
  approvedProjectsCount: number;
  pendingProjectsCount: number;
  totalSalesCount: number;
  grossRevenue: number;
  totalCommission: number;
  netEarnings: number;
  availableBalance: number;
  pendingPayoutAmount: number;
  projects: ProjectProduct[];
  recentEarnings: SellerEarning[];
  recentPayouts: SellerPayout[];
}

export interface MarketplaceSettings {
  commissionPercentage: number;
  minProjectPrice: number;
  maxProjectPrice: number;
  autoApproveProjects: boolean;
  adminAlertEmail: string;
}

export interface SubmitProjectPayload {
  title: string;
  shortDescription: string;
  overviewDescription: string;
  categoryId: string;
  technologies: string;
  featuresList: string;
  systemRequirements?: string;
  deliverablesIncluded?: string;
  difficultyLevel: string;
  demoVideoUrl?: string;
  livePreviewUrl?: string;
  githubUrl?: string;
  priceInInr: number;
  originalPriceInInr?: number;
  licenseType: string;
  customLicenseDetails?: string;
  thumbnailUrl: string;
  screenshots: string[];
  zipFileUrl?: string;
  documentationUrl?: string;
  installationGuide?: string;
  databaseFileUrl?: string;
}

export function normalizeProjectCategory(raw: any): ProjectCategory {
  return {
    id: raw.id || raw.Id || '',
    name: raw.name || raw.Name || '',
    slug: raw.slug || raw.Slug || '',
    description: raw.description ?? raw.Description,
    iconName: raw.iconName || raw.IconName || 'Folder',
    displayOrder: raw.displayOrder ?? raw.DisplayOrder ?? 0,
    isActive: raw.isActive ?? raw.IsActive ?? true,
    projectCount: raw.projectCount ?? raw.ProjectCount ?? 0,
  };
}

export function normalizeProjectResource(raw: any): ProjectResource {
  return {
    id: raw.id || raw.Id || '',
    projectId: raw.projectId || raw.ProjectId || '',
    resourceName: raw.resourceName || raw.ResourceName || '',
    resourceType: raw.resourceType || raw.ResourceType || 'Resource',
    fileUrl: raw.fileUrl || raw.FileUrl || '',
    fileSize: raw.fileSize || raw.FileSize || '',
    isPreviewAllowed: raw.isPreviewAllowed ?? raw.IsPreviewAllowed ?? false,
    sortOrder: raw.sortOrder ?? raw.SortOrder ?? 0,
  };
}

export function normalizeProjectProduct(raw: any): ProjectProduct {
  const rawResources = raw.resources || raw.Resources || [];
  const rawReviews = raw.reviews || raw.Reviews || [];
  const rawScreenshots = raw.screenshots || raw.Screenshots || [];

  return {
    id: raw.id || raw.Id || '',
    title: raw.title || raw.Title || '',
    subtitle: raw.subtitle || raw.Subtitle || '',
    shortDescription: raw.shortDescription || raw.ShortDescription || raw.subtitle || raw.Subtitle || '',
    slug: raw.slug || raw.Slug || '',
    categoryId: raw.categoryId || raw.CategoryId || '',
    categoryName: raw.categoryName || raw.CategoryName || 'General',
    sellerId: raw.sellerId || raw.SellerId,
    sellerName: raw.sellerName || raw.SellerName || 'NEXORA Team',
    sellerEmail: raw.sellerEmail || raw.SellerEmail,
    priceInInr: Number(raw.priceInInr ?? raw.PriceInInr ?? 0),
    originalPriceInInr: raw.originalPriceInInr ?? raw.OriginalPriceInInr ? Number(raw.originalPriceInInr ?? raw.OriginalPriceInInr) : undefined,
    discountPercentage: Number(raw.discountPercentage ?? raw.DiscountPercentage ?? 0),
    isFree: raw.isFree ?? raw.IsFree ?? false,
    badgeText: raw.badgeText || raw.BadgeText || '',
    thumbnailUrl: raw.thumbnailUrl || raw.ThumbnailUrl || '',
    demoVideoUrl: raw.demoVideoUrl || raw.DemoVideoUrl || '',
    livePreviewUrl: raw.livePreviewUrl || raw.LivePreviewUrl,
    githubUrl: raw.githubUrl || raw.GithubUrl,
    licenseType: raw.licenseType || raw.LicenseType || 'Standard License',
    customLicenseDetails: raw.customLicenseDetails || raw.CustomLicenseDetails,
    technologies: raw.technologies || raw.Technologies || '',
    overviewDescription: raw.overviewDescription || raw.OverviewDescription || '',
    featuresList: raw.featuresList || raw.FeaturesList || '',
    systemRequirements: raw.systemRequirements || raw.SystemRequirements || '',
    deliverablesIncluded: raw.deliverablesIncluded || raw.DeliverablesIncluded || '',
    difficultyLevel: raw.difficultyLevel || raw.DifficultyLevel || 'Intermediate',
    zipFileUrl: raw.zipFileUrl || raw.ZipFileUrl,
    documentationUrl: raw.documentationUrl || raw.DocumentationUrl,
    installationGuide: raw.installationGuide || raw.InstallationGuide,
    databaseFileUrl: raw.databaseFileUrl || raw.DatabaseFileUrl,
    screenshots: Array.isArray(rawScreenshots) ? rawScreenshots : [],
    rating: Number(raw.rating ?? raw.Rating ?? 4.9),
    purchaseCount: Number(raw.purchaseCount ?? raw.PurchaseCount ?? 0),
    viewCount: Number(raw.viewCount ?? raw.ViewCount ?? 0),
    status: raw.status || raw.Status || 'Published',
    adminFeedback: raw.adminFeedback || raw.AdminFeedback,
    isPublished: raw.isPublished ?? raw.IsPublished ?? true,
    isFeatured: raw.isFeatured ?? raw.IsFeatured ?? false,
    hasPurchased: raw.hasPurchased ?? raw.HasPurchased ?? false,
    isSeller: raw.isSeller ?? raw.IsSeller ?? false,
    createdAt: raw.createdAt || raw.CreatedAt || '',
    resources: rawResources.map(normalizeProjectResource),
    reviews: rawReviews.map((r: any) => ({
      id: r.id || r.Id || '',
      projectId: r.projectId || r.ProjectId || '',
      userId: r.userId || r.UserId || '',
      buyerName: r.buyerName || r.BuyerName || 'Verified Buyer',
      rating: Number(r.rating ?? r.Rating ?? 5),
      reviewText: r.reviewText || r.ReviewText || '',
      createdAt: r.createdAt || r.CreatedAt || '',
    })),
    reviewCount: Number(raw.reviewCount ?? raw.ReviewCount ?? rawReviews.length ?? 0),
  };
}
