// API Response Standard Envelope
export interface ApiResponse<T> {
  status: number;
  message: string;
  data: T;
  error?: string;
}

// Auth DTOs
export interface LoginRequest {
  EMAIL: string;
  PASSWORD: string;
}

export interface LoginResponse {
  TOKEN: string;
  USER_ID: string;
  EMAIL: string;
  ROLE: string;
  EXPIRES_AT: string;
  USER_PROFILE_ID?: string;
  FULL_NAME?: string;
  PICTURE?: string;
}

export interface GoogleLoginRequest {
  Credential?: string;
  AccessToken?: string;
  Email?: string;
  FullName?: string;
  Picture?: string;
}

export interface RegisterRequest {
  FULL_NAME: string;
  EMAIL: string;
  PASSWORD: string;
  PHONE?: string;
}

export interface RegisterResponse {
  USER_ID: string;
  USER_PROFILE_ID: string;
  EMAIL: string;
  TOKEN: string;
}

// User Dashboard DTOs
export interface DashboardSummaryResponse {
  TOTAL_JOBS_FOUND: number;
  TOTAL_MATCHED_JOBS: number;
  TOTAL_APPLICATIONS: number;
  TOTAL_SUBMITTED: number;
  TOTAL_PENDING: number;
  TOTAL_REJECTED: number;
  TOTAL_INTERVIEWS: number;
  TOTAL_OFFERS: number;
  TOTAL_ACTION_REQUIRED: number;
}

export interface ApplicationSourceResponse {
  SOURCE_NAME: string;
  APPLICATION_COUNT: number;
}

export interface ApplicationLocationResponse {
  LOCATION_NAME: string;
  APPLICATION_COUNT: number;
}

export interface DashboardResponse {
  summary?: DashboardSummaryResponse;
  sources: ApplicationSourceResponse[];
  locations: ApplicationLocationResponse[];
}

// Job DTOs
export interface JobSearchRequest {
  SEARCH?: string;
  SOURCE?: string;
  LOCATION?: string;
  COMPANY?: string;
  SKILLS?: string;
  WORK_MODE?: number;
  JOB_TYPE?: number;
  SALARY_MIN?: number;
  SALARY_MAX?: number;
  EXPERIENCE_MIN?: number;
  EXPERIENCE_MAX?: number;
  DATE_POSTED?: string;
  MIN_MATCH_SCORE?: number;
  PAGE?: number;
  PAGE_SIZE?: number;
}

export interface JobResponse {
  JOB_ID: string;
  EXTERNAL_JOB_ID?: string;
  JOB_TITLE: string;
  DESCRIPTION?: string;
  COMPANY_NAME: string;
  COMPANY_DOMAIN?: string;
  COMPANY_LOGO?: string;
  LOCATION: string;
  SOURCE_NAME: string;
  JOB_TYPE: number; // 0: FullTime, 1: PartTime, 2: Contract, 3: Internship, 4: Freelance
  WORK_MODE: number; // 0: OnSite, 1: Hybrid, 2: Remote
  SALARY_MIN?: number;
  SALARY_MAX?: number;
  MIN_EXPERIENCE?: number;
  MAX_EXPERIENCE?: number;
  POSTED_DATE: string;
  JOB_URL?: string;
  APPLICATION_URL?: string;
  APPLICATION_METHOD?: string;
  REQUIRED_SKILLS?: string;
  REQUIRED_SKILLS_TEXT?: string;
  PREFERRED_SKILLS?: string;
  PREFERRED_SKILLS_TEXT?: string;
  MATCH_SCORE_PERCENT?: number;
  IS_MATCHED?: boolean;
  APPLICATION_STATUS?: number;
  MATCHING_SKILLS?: string[];
  MISSING_SKILLS?: string[];
}

export interface JobMatchResponse {
  JOB_ID: string;
  MATCH_SCORE: number;
  SKILL_MATCH_PERCENTAGE?: number;
  MATCHING_SKILLS: string[];
  MISSING_SKILLS: string[];
  IS_EXPERIENCE_COMPATIBLE: boolean;
  IS_LOCATION_COMPATIBLE: boolean;
  IS_WORK_MODE_COMPATIBLE: boolean;
  EXPERIENCE_EXPLANATION?: string;
  LOCATION_EXPLANATION?: string;
  EXPLANATION: string;
}

export interface PlatformIntegration {
  id: string;
  name: string;
  slug: string;
  logo: string;
  status: 'connected' | 'disconnected' | 'pending_approval' | 'configuring';
  statusMessage?: string;
  lastSyncAt?: string;
  officialApiSupported: boolean;
  officialApiName: string;
  feedUrl?: string;
  clientId?: string;
  clientSecretMasked?: string;
  region: string;
  requiresPartnerApproval: boolean;
  isPartnerApproved: boolean;
  errorNotice?: string;
  totalJobsSynced: number;
}

// Application DTOs
export interface ApplicationSearchRequest {
  SEARCH?: string;
  STATUS?: number;
  SOURCE?: string;
  LOCATION?: string;
  COMPANY?: string;
  MIN_MATCH_SCORE?: number;
  PAGE?: number;
  PAGE_SIZE?: number;
}

export interface ApplicationResponse {
  APPLICATION_ID: string;
  USER_ID?: string;
  USER_NAME?: string;
  USER_EMAIL?: string;
  JOB_ID: string;
  JOB_TITLE: string;
  COMPANY_NAME: string;
  COMPANY_LOGO?: string;
  LOCATION: string;
  SOURCE: string;
  SOURCE_NAME?: string;
  JOB_URL?: string;
  STATUS: number;
  STATUS_NAME?: string;
  SUBMISSION_MODE?: number;
  MATCH_SCORE: number;
  APPLIED_DATE: string;
  APPLIED_AT?: string;
  APPLICATION_METHOD?: string;
  RESUME_NAME?: string;
  COVER_LETTER_NAME?: string;
  CONFIRMATION_EMAIL_STATUS?: number;
  CONFIRMATION_EMAIL_STATUS_NAME?: string;
  CONFIRMATION_RECEIVED_AT?: string;
  FAILURE_REASON?: string;
  FAILED_STEP?: string;
  LAST_UPDATED?: string;
  CREATED_AT: string;
  NOTES?: string;
}

export interface ApplicationSubmittedField {
  FIELD_ID: string;
  APPLICATION_ID: string;
  FIELD_NAME: string;
  FIELD_VALUE: string;
  CATEGORY: string;
  IS_CUSTOM_QUESTION: boolean;
}

export interface ApplicationEmailConfirmation {
  CONFIRMATION_ID: string;
  APPLICATION_ID: string;
  FROM_EMAIL: string;
  SUBJECT: string;
  RECEIVED_AT: string;
  MESSAGE_ID?: string;
  BODY_SNIPPET?: string;
  IS_MATCHED: boolean;
}

export interface AutomationJobLog {
  JOB_TITLE: string;
  COMPANY_NAME: string;
  STAGE: string;
  MATCH_SCORE: number;
  STATUS_REASON: string;
  TIMESTAMP: string;
}

export interface AutomationTelemetryStatus {
  IS_RUNNING: boolean;
  STATUS: string;
  JOBS_SCANNED: number;
  JOBS_VERIFIED?: number;
  JOBS_MATCHED: number;
  APPLICATIONS_STARTED: number;
  APPLICATIONS_SUBMITTED: number;
  ACTION_REQUIRED_COUNT?: number;
  FAILED_COUNT: number;
  CURRENT_SOURCE: string;
  LAST_RUN_TIME?: string;
  JOB_LOGS?: AutomationJobLog[];
}

export interface DashboardStatistics {
  JOBS_DISCOVERED: number;
  APPLICATIONS_SUBMITTED: number;
  CONFIRMED_COUNT: number;
  FAILED_COUNT: number;
  INTERVIEWS_COUNT: number;
  OFFERS_COUNT: number;
}

export interface UpdateApplicationStatusRequest {
  APPLICATION_ID?: string;
  STATUS: number;
  NOTES?: string;
  REMARKS?: string;
}

export interface AddApplicationNoteRequest {
  APPLICATION_ID?: string;
  NOTE: string;
}

export interface ApplicationHistoryResponse {
  APPLICATION_ID: string;
  STATUS_FROM: number;
  STATUS_TO: number;
  TIMESTAMP: string;
  EVENT_NOTES?: string;
  EVENT_TYPE?: string;
  MESSAGE?: string;
}

export interface ApplicationAnswerResponse {
  QUESTION: string;
  ANSWER: string;
  ANSWER_SOURCE: string;
  IS_AI_GENERATED: boolean;
  IS_USER_APPROVED: boolean;
}

// Profile & Resume DTOs
export interface GetProfileResponse {
  USER_PROFILE_ID: string;
  USER_ID: string;
  FULL_NAME: string;
  EMAIL: string;
  PHONE?: string;
  CURRENT_LOCATION?: string;
  TOTAL_EXPERIENCE_YEARS: number;
  NOTICE_PERIOD_DAYS: number;
  EXPECTED_SALARY: number;
  WORK_AUTHORIZATION?: string;
  PROFILE_PICTURE_URL?: string;
  LINKEDIN_URL?: string;
  GITHUB_URL?: string;
  PORTFOLIO_URL?: string;
  CREATED_AT: string;
}

export interface UpdateUserProfileRequest {
  FULL_NAME: string;
  PHONE?: string;
  CURRENT_LOCATION?: string;
  TOTAL_EXPERIENCE_YEARS: number;
  NOTICE_PERIOD_DAYS: number;
  EXPECTED_SALARY: number;
  WORK_AUTHORIZATION?: string;
  PROFILE_PICTURE_URL?: string;
  LINKEDIN_URL?: string;
  GITHUB_URL?: string;
  PORTFOLIO_URL?: string;
}

export interface ResumeResponse {
  RESUME_ID: string;
  ORIGINAL_FILE_NAME: string;
  STORED_FILE_NAME: string;
  CONTENT_TYPE: string;
  FILE_SIZE: number;
  VERSION_NUMBER: number;
  IS_ACTIVE: boolean;
  UPLOADED_AT: string;
  RAW_TEXT?: string;
}

export interface ResumeSkillDto {
  SKILL_NAME: string;
}

export interface ParsedResumeData {
  CANDIDATE_NAME: string;
  EMAIL: string;
  PHONE: string;
  SKILLS: ResumeSkillDto[];
}

export interface AtsDimensionScore {
  SCORE: number;
  LABEL: string;
  STATUS: string;
  DESCRIPTION: string;
}

export interface AtsScoreResponse {
  OVERALL_SCORE: number;
  RATING: string;
  SUMMARY: string;
  KEYWORDS_MATCH: AtsDimensionScore;
  FORMAT_STRUCTURE: AtsDimensionScore;
  IMPACT_METRICS: AtsDimensionScore;
  READABILITY: AtsDimensionScore;
  DETECTED_KEYWORDS: string[];
  MISSING_RECOMMENDED_KEYWORDS: string[];
  STRENGTHS: string[];
  IMPROVEMENT_TIPS: string[];
}

export interface ResumeExperienceItem {
  COMPANY: string;
  ROLE: string;
  DURATION: string;
  LOCATION: string;
  DESCRIPTION: string;
}

export interface ResumeEducationItem {
  INSTITUTION: string;
  DEGREE: string;
  YEAR: string;
}

export interface CreateResumeRequest {
  FULL_NAME: string;
  PROFESSIONAL_TITLE: string;
  EMAIL: string;
  PHONE: string;
  LOCATION: string;
  LINKEDIN_URL?: string;
  GITHUB_URL?: string;
  PORTFOLIO_URL?: string;
  SUMMARY: string;
  EXPERIENCES: ResumeExperienceItem[];
  EDUCATION: ResumeEducationItem[];
  SKILLS: string[];
  CERTIFICATIONS?: string[];
  TEMPLATE?: string;
  RAW_TEXT?: string;
}

export interface JobPreferenceResponse {
  MINIMUM_EXPERIENCE: number;
  MAXIMUM_EXPERIENCE: number;
  PREFERRED_JOB_TYPES: number;
  PREFERRED_WORK_MODES: number;
  MINIMUM_MATCH_SCORE_PERCENT: number;
  TARGET_LOCATIONS?: string;
  TARGET_SKILLS?: string;
}

// Source & Logs DTOs
export interface JobSourceResponse {
  SOURCE_ID: string;
  NAME: string;
  BASE_URL: string;
  IS_ACTIVE: boolean;
  CONNECTOR_TYPE_NAME: string;
  TOTAL_JOBS_DISCOVERED?: number;
  JOB_COUNT?: number;
  LAST_RUN_TIME?: string;
  LAST_SYNC_AT?: string;
}

export interface JobStatisticsResponse {
  TOTAL_JOBS: number;
  NEW_TODAY: number;
  AI_MATCHED: number;
  SOURCE_COUNTS: Record<string, number>;
}

// Notification DTOs
export interface NotificationResponse {
  NOTIFICATION_ID: string;
  TITLE: string;
  MESSAGE: string;
  TYPE: number;
  IS_READ: boolean;
  CREATED_AT: string;
}

// Daily Report DTOs
export interface DailyReportResponse {
  REPORT_ID: string;
  REPORT_DATE: string;
  DISCOVERED_COUNT: number;
  MATCHED_COUNT: number;
  SUBMITTED_COUNT: number;
  PENDING_COUNT: number;
  ACTION_REQUIRED_COUNT: number;
  FAILED_COUNT: number;
  INTERVIEW_COUNT: number;
  REJECTION_COUNT: number;
  OFFER_COUNT: number;
  AVERAGE_MATCH_SCORE?: number;
  BREAKDOWN_BY_SOURCE_JSON?: string;
  BREAKDOWN_BY_LOCATION_JSON?: string;
}

// Admin DTOs
export interface AdminDashboardResponse {
  TOTAL_USERS: number;
  ACTIVE_USERS: number;
  INACTIVE_USERS: number;
  TOTAL_JOBS: number;
  ACTIVE_JOBS: number;
  EXPIRED_JOBS: number;
  TOTAL_APPLICATIONS: number;
  SUBMITTED_APPLICATIONS: number;
  PENDING_APPLICATIONS: number;
  REJECTED_APPLICATIONS: number;
  INTERVIEW_APPLICATIONS: number;
  OFFER_APPLICATIONS: number;
  TOTAL_JOB_SOURCES: number;
  APPLICATIONS_TODAY: number;
  APPLICATIONS_THIS_WEEK: number;
  APPLICATIONS_THIS_MONTH: number;
  JOB_SEARCHES_TODAY: number;
  JOB_SEARCHES_THIS_WEEK: number;
}

export interface AdminUserResponse {
  USER_ID: string;
  EMAIL: string;
  FULL_NAME?: string;
  PHONE?: string;
  LOCATION?: string;
  EXPERIENCE_YEARS: number;
  STATUS: string;
  CREATED_AT: string;
  TOTAL_APPLICATIONS: number;
}

export interface AdminSystemSettingDto {
  SETTING_KEY: string;
  SETTING_VALUE: string;
  DESCRIPTION?: string;
  UPDATED_AT: string;
}

// Automation Run Engine State
export type AutomationRunState = 
  | 'IDLE'
  | 'QUEUED'
  | 'STARTING'
  | 'SEARCHING'
  | 'MATCHING'
  | 'APPLYING'
  | 'WAITING_FOR_ACTION'
  | 'COMPLETING'
  | 'COMPLETED'
  | 'FAILED'
  | 'STOPPED';

export interface AutomationRunStatus {
  runId: string;
  status: AutomationRunState;
  startedAt: string;
  completedAt?: string;
  currentSource?: string;
  jobsDiscovered: number;
  jobsMatched: number;
  applicationsAttempted: number;
  applicationsSuccessful: number;
  actionRequiredCount: number;
  jobsSkipped: number;
  applicationsFailed: number;
  logs: { timestamp: string; message: string; type: 'info' | 'success' | 'warning' | 'error' }[];
}

export interface AiToolItemDto {
  id: string;
  name: string;
  description: string;
  path: string;
  icon: string;
  gradient: string;
  badge?: string;
  badgeColor?: string;
  isActive: boolean;
  sortOrder: number;
  openInNewTab?: boolean;
  createdAt?: string;
  updatedAt?: string;
}
