export interface PreparationVideo {
  id: string;
  packageId: string;
  title: string;
  description?: string;
  videoUrl: string;
  category: string;
  durationMinutes: number;
  sortOrder: number;
  isPreviewAllowed: boolean;
  isLocked: boolean;
}

export interface PreparationNote {
  id: string;
  packageId: string;
  title: string;
  topic: string;
  writtenContent?: string;
  pdfFileUrl?: string;
  allowDownload: boolean;
  sortOrder: number;
  isPreviewAllowed: boolean;
  isLocked: boolean;
}

export interface PreparationQuestion {
  id: string;
  packageId: string;
  questionText: string;
  answerExplanation: string;
  category: string;
  difficultyLevel: string; // "Easy", "Medium", "Hard"
  sortOrder: number;
  isPreviewAllowed: boolean;
  isLocked: boolean;
}

export interface PreparationTopic {
  id: string;
  packageId: string;
  title: string;
  description: string;
  keyTakeaways?: string;
  sortOrder: number;
  isLocked: boolean;
}

export interface PreparationAssignment {
  id: string;
  packageId: string;
  title: string;
  problemStatement: string;
  starterCodeOrHints?: string;
  estimatedHours: number;
  sortOrder: number;
  isLocked: boolean;
}

export interface PreparationResource {
  id: string;
  packageId: string;
  title: string;
  url: string;
  resourceType: string;
  description?: string;
  sortOrder: number;
  isLocked: boolean;
}

export interface JobPreparationPackage {
  id: string;
  title: string;
  roleCategory: string;
  targetJobId?: string;
  targetJobTitle?: string;
  priceInInr: number;
  originalPriceInInr?: number;
  summaryDescription: string;
  syllabusRoadmap?: string;
  isActive: boolean;
  isDraft: boolean;
  lifetimeAccess: boolean;
  isUnlocked: boolean;

  videoCount: number;
  noteCount: number;
  questionCount: number;
  topicCount: number;
  assignmentCount: number;
  resourceCount: number;

  videos: PreparationVideo[];
  notes: PreparationNote[];
  questions: PreparationQuestion[];
  topics: PreparationTopic[];
  assignments: PreparationAssignment[];
  resources: PreparationResource[];
}

export interface PaymentOrderResponse {
  orderId: string;
  paymentSessionId: string;
  packageId: string;
  packageTitle: string;
  amount: number;
  currency: string;
  cashfreeAppId: string;
  environment: string;
  checkoutUrl: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
}

export interface VerifyPaymentRequest {
  orderId: string;
  paymentSessionId?: string;
  transactionId?: string;
  gateway?: string;
}

export interface VerifyPaymentResponse {
  success: boolean;
  message: string;
  packageId: string;
  transactionId: string;
  accessGranted: boolean;
  grantedAt: string;
}

export interface UserPurchasedPackageSummary {
  packageId: string;
  title: string;
  roleCategory: string;
  jobId?: string;
  jobTitle?: string;
  companyName?: string;
  amountPaid: number;
  transactionId: string;
  purchasedAt: string;
  videoCount: number;
  noteCount: number;
  questionCount: number;
}

export interface CreatePackageRequest {
  title: string;
  roleCategory: string;
  targetJobId?: string;
  priceInInr: number;
  originalPriceInInr?: number;
  summaryDescription: string;
  syllabusRoadmap?: string;
  isActive: boolean;
  isDraft: boolean;
}

export const normalizePreparationPackage = (raw: any): JobPreparationPackage | null => {
  if (!raw) return null;
  return {
    id: raw.Id || raw.id || '',
    title: raw.Title || raw.title || '',
    roleCategory: raw.RoleCategory || raw.roleCategory || 'General Tech',
    targetJobId: raw.TargetJobId || raw.targetJobId,
    targetJobTitle: raw.TargetJobTitle || raw.targetJobTitle,
    priceInInr: raw.PriceInInr ?? raw.priceInInr ?? 0,
    originalPriceInInr: raw.OriginalPriceInInr ?? raw.originalPriceInInr,
    summaryDescription: raw.SummaryDescription || raw.summaryDescription || '',
    syllabusRoadmap: raw.SyllabusRoadmap || raw.syllabusRoadmap || '',
    isActive: raw.IsActive ?? raw.isActive ?? true,
    isDraft: raw.IsDraft ?? raw.isDraft ?? false,
    lifetimeAccess: raw.LifetimeAccess ?? raw.lifetimeAccess ?? true,
    isUnlocked: raw.IsUnlocked ?? raw.isUnlocked ?? false,
    videoCount: raw.VideoCount ?? raw.videoCount ?? (raw.Videos?.length || raw.videos?.length || 0),
    noteCount: raw.NoteCount ?? raw.noteCount ?? (raw.Notes?.length || raw.notes?.length || 0),
    questionCount: raw.QuestionCount ?? raw.questionCount ?? (raw.Questions?.length || raw.questions?.length || 0),
    topicCount: raw.TopicCount ?? raw.topicCount ?? (raw.Topics?.length || raw.topics?.length || 0),
    assignmentCount: raw.AssignmentCount ?? raw.assignmentCount ?? (raw.Assignments?.length || raw.assignments?.length || 0),
    resourceCount: raw.ResourceCount ?? raw.resourceCount ?? (raw.Resources?.length || raw.resources?.length || 0),
    videos: (raw.Videos || raw.videos || []).map((v: any) => ({
      id: v.Id || v.id || '',
      packageId: v.PackageId || v.packageId || '',
      title: v.Title || v.title || '',
      description: v.Description ?? v.description,
      videoUrl: v.VideoUrl || v.videoUrl || '',
      category: v.Category || v.category || '',
      durationMinutes: v.DurationMinutes ?? v.durationMinutes ?? 0,
      sortOrder: v.SortOrder ?? v.sortOrder ?? 0,
      isPreviewAllowed: v.IsPreviewAllowed ?? v.isPreviewAllowed ?? false,
      isLocked: v.IsLocked ?? v.isLocked ?? false,
    })),
    notes: (raw.Notes || raw.notes || []).map((n: any) => ({
      id: n.Id || n.id || '',
      packageId: n.PackageId || n.packageId || '',
      title: n.Title || n.title || '',
      topic: n.Topic || n.topic || '',
      writtenContent: n.WrittenContent ?? n.writtenContent,
      pdfFileUrl: n.PdfFileUrl ?? n.pdfFileUrl,
      allowDownload: n.AllowDownload ?? n.allowDownload ?? false,
      sortOrder: n.SortOrder ?? n.sortOrder ?? 0,
      isPreviewAllowed: n.IsPreviewAllowed ?? n.isPreviewAllowed ?? false,
      isLocked: n.IsLocked ?? n.isLocked ?? false,
    })),
    questions: (raw.Questions || raw.questions || []).map((q: any) => ({
      id: q.Id || q.id || '',
      packageId: q.PackageId || q.packageId || '',
      questionText: q.QuestionText || q.questionText || '',
      answerExplanation: q.AnswerExplanation || q.answerExplanation || '',
      category: q.Category || q.category || '',
      difficultyLevel: q.DifficultyLevel || q.difficultyLevel || 'Medium',
      sortOrder: q.SortOrder ?? q.sortOrder ?? 0,
      isPreviewAllowed: q.IsPreviewAllowed ?? q.isPreviewAllowed ?? false,
      isLocked: q.IsLocked ?? q.isLocked ?? false,
    })),
    topics: (raw.Topics || raw.topics || []).map((t: any) => ({
      id: t.Id || t.id || '',
      packageId: t.PackageId || t.packageId || '',
      title: t.Title || t.title || '',
      description: t.Description || t.description || '',
      keyTakeaways: t.KeyTakeaways ?? t.keyTakeaways,
      sortOrder: t.SortOrder ?? t.sortOrder ?? 0,
      isLocked: t.IsLocked ?? t.isLocked ?? false,
    })),
    assignments: (raw.Assignments || raw.assignments || []).map((a: any) => ({
      id: a.Id || a.id || '',
      packageId: a.PackageId || a.packageId || '',
      title: a.Title || a.title || '',
      problemStatement: a.ProblemStatement || a.problemStatement || '',
      starterCodeOrHints: a.StarterCodeOrHints ?? a.starterCodeOrHints,
      estimatedHours: a.EstimatedHours ?? a.estimatedHours ?? 0,
      sortOrder: a.SortOrder ?? a.sortOrder ?? 0,
      isLocked: a.IsLocked ?? a.isLocked ?? false,
    })),
    resources: (raw.Resources || raw.resources || []).map((r: any) => ({
      id: r.Id || r.id || '',
      packageId: r.PackageId || r.packageId || '',
      title: r.Title || r.title || '',
      url: r.Url || r.url || '',
      resourceType: r.ResourceType || r.resourceType || '',
      description: r.Description ?? r.description,
      sortOrder: r.SortOrder ?? r.sortOrder ?? 0,
      isLocked: r.IsLocked ?? r.isLocked ?? false,
    })),
  };
};

