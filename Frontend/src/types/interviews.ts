export interface InterviewCompany {
  id: string;
  name: string;
  slug: string;
  logoUrl: string;
  industry: string;
  website: string;
  description?: string;
  experienceCount: number;
  questionCount: number;
}

export interface InterviewRound {
  id: string;
  roundNumber: number;
  roundName: string;
  roundType: string;
  durationMinutes: string;
  difficulty: string;
  description: string;
  questionsAsked: string;
  solutionsOrTips: string;
}

export interface InterviewExperience {
  id: string;
  title: string;
  companyId: string;
  companyName: string;
  companyLogoUrl: string;
  roleTitle: string;
  location: string;
  experienceLevel: string;
  difficultyLevel: string;
  verdict: string;
  offeredCompensation: string;
  interviewDate: string;
  overview: string;
  candidateTips: string;
  keyTakeaways: string;
  isPremium: boolean;
  priceInInr: number;
  previewSnippet: string;
  candidateDisplayName: string;
  moderationStatus: string;
  isPublished: boolean;
  isFeatured: boolean;
  viewCount: number;
  hasAccess: boolean;
  rounds: InterviewRound[];
}

export interface InterviewQuestionItem {
  id: string;
  questionNumber: number;
  questionText: string;
  questionType: string;
  optionsJson?: string;
  correctOption?: string;
  answerAndExplanation: string;
  codeSnippet?: string;
  interviewerTips?: string;
  difficulty: string;
  isPreviewAllowed: boolean;
}

export interface InterviewQuestionSet {
  id: string;
  title: string;
  subtitle: string;
  companyId?: string;
  companyName: string;
  targetRole: string;
  category: string;
  difficulty: string;
  totalQuestions: number;
  isPremium: boolean;
  priceInInr: number;
  isPublished: boolean;
  isFeatured: boolean;
  hasAccess: boolean;
  questions: InterviewQuestionItem[];
}

export interface InterviewOrderAdmin {
  id: string;
  userId: string;
  userEmail: string;
  itemTitle: string;
  itemType: string;
  amountPaid: number;
  currency: string;
  paymentOrderId: string;
  paymentStatus: string;
  purchasedAt: string;
}

export function normalizeInterviewCompany(raw: any): InterviewCompany {
  return {
    id: raw.id || raw.Id || '',
    name: raw.name || raw.Name || '',
    slug: raw.slug || raw.Slug || '',
    logoUrl: raw.logoUrl || raw.LogoUrl || 'https://logo.clearbit.com/google.com',
    industry: raw.industry || raw.Industry || 'Technology',
    website: raw.website || raw.Website || '',
    description: raw.description ?? raw.Description,
    experienceCount: raw.experienceCount ?? raw.ExperienceCount ?? 0,
    questionCount: raw.questionCount ?? raw.QuestionCount ?? 0,
  };
}

export function normalizeInterviewRound(raw: any): InterviewRound {
  return {
    id: raw.id || raw.Id || '',
    roundNumber: raw.roundNumber ?? raw.RoundNumber ?? 1,
    roundName: raw.roundName || raw.RoundName || '',
    roundType: raw.roundType || raw.RoundType || 'Technical',
    durationMinutes: raw.durationMinutes || raw.DurationMinutes || '45 mins',
    difficulty: raw.difficulty || raw.Difficulty || 'Medium',
    description: raw.description || raw.Description || '',
    questionsAsked: raw.questionsAsked || raw.QuestionsAsked || '',
    solutionsOrTips: raw.solutionsOrTips || raw.SolutionsOrTips || '',
  };
}

export function normalizeInterviewExperience(raw: any): InterviewExperience {
  const rawRounds = raw.rounds || raw.Rounds || [];
  return {
    id: raw.id || raw.Id || '',
    title: raw.title || raw.Title || '',
    companyId: raw.companyId || raw.CompanyId || '',
    companyName: raw.companyName || raw.CompanyName || 'Tech Company',
    companyLogoUrl: raw.companyLogoUrl || raw.CompanyLogoUrl || 'https://logo.clearbit.com/google.com',
    roleTitle: raw.roleTitle || raw.RoleTitle || '',
    location: raw.location || raw.Location || 'India',
    experienceLevel: raw.experienceLevel || raw.ExperienceLevel || 'Fresher',
    difficultyLevel: raw.difficultyLevel || raw.DifficultyLevel || 'Medium',
    verdict: raw.verdict || raw.Verdict || 'Offered',
    offeredCompensation: raw.offeredCompensation || raw.OfferedCompensation || '',
    interviewDate: raw.interviewDate || raw.InterviewDate || new Date().toISOString(),
    overview: raw.overview || raw.Overview || '',
    candidateTips: raw.candidateTips || raw.CandidateTips || '',
    keyTakeaways: raw.keyTakeaways || raw.KeyTakeaways || '',
    isPremium: raw.isPremium ?? raw.IsPremium ?? false,
    priceInInr: raw.priceInInr ?? raw.PriceInInr ?? 0,
    previewSnippet: raw.previewSnippet || raw.PreviewSnippet || '',
    candidateDisplayName: raw.candidateDisplayName || raw.CandidateDisplayName || 'Candidate',
    moderationStatus: raw.moderationStatus || raw.ModerationStatus || 'Approved',
    isPublished: raw.isPublished ?? raw.IsPublished ?? true,
    isFeatured: raw.isFeatured ?? raw.IsFeatured ?? false,
    viewCount: raw.viewCount ?? raw.ViewCount ?? 0,
    hasAccess: raw.hasAccess ?? raw.HasAccess ?? false,
    rounds: Array.isArray(rawRounds) ? rawRounds.map(normalizeInterviewRound) : [],
  };
}

export function normalizeQuestionItem(raw: any): InterviewQuestionItem {
  return {
    id: raw.id || raw.Id || '',
    questionNumber: raw.questionNumber ?? raw.QuestionNumber ?? 1,
    questionText: raw.questionText || raw.QuestionText || '',
    questionType: raw.questionType || raw.QuestionType || 'Descriptive',
    optionsJson: raw.optionsJson || raw.OptionsJson,
    correctOption: raw.correctOption || raw.CorrectOption,
    answerAndExplanation: raw.answerAndExplanation || raw.AnswerAndExplanation || '',
    codeSnippet: raw.codeSnippet || raw.CodeSnippet,
    interviewerTips: raw.interviewerTips || raw.InterviewerTips,
    difficulty: raw.difficulty || raw.Difficulty || 'Medium',
    isPreviewAllowed: raw.isPreviewAllowed ?? raw.IsPreviewAllowed ?? false,
  };
}

export function normalizeQuestionSet(raw: any): InterviewQuestionSet {
  const rawQ = raw.questions || raw.Questions || [];
  return {
    id: raw.id || raw.Id || '',
    title: raw.title || raw.Title || '',
    subtitle: raw.subtitle || raw.Subtitle || '',
    companyId: raw.companyId || raw.CompanyId,
    companyName: raw.companyName || raw.CompanyName || 'Top Tech',
    targetRole: raw.targetRole || raw.TargetRole || 'Software Engineer',
    category: raw.category || raw.Category || 'Technical',
    difficulty: raw.difficulty || raw.Difficulty || 'Intermediate',
    totalQuestions: raw.totalQuestions ?? raw.TotalQuestions ?? 0,
    isPremium: raw.isPremium ?? raw.IsPremium ?? false,
    priceInInr: raw.priceInInr ?? raw.PriceInInr ?? 0,
    isPublished: raw.isPublished ?? raw.IsPublished ?? true,
    isFeatured: raw.isFeatured ?? raw.IsFeatured ?? false,
    hasAccess: raw.hasAccess ?? raw.HasAccess ?? false,
    questions: Array.isArray(rawQ) ? rawQ.map(normalizeQuestionItem) : [],
  };
}

