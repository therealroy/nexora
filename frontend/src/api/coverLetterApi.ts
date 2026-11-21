import { apiClient } from './apiClient';
import type { ApiResponse } from '../types';

export interface CoverLetterDocument {
  id: string;
  title: string;
  documentType: string;
  generationMethod: string;
  jobId?: string;
  jobTitle: string;
  companyName: string;
  hiringManagerName?: string;
  companyWebsite?: string;
  jobLocation?: string;
  content: string;
  subjectLine?: string;
  writingTone: string;
  documentLength: string;
  experienceLevel: string;
  selectedTemplate: string;
  focusArea: string;
  matchingSkills: string[];
  missingSkills: string[];
  isSaved: boolean;
  downloadsCount: number;
  createdAt: string;
  updatedAt?: string;
}

export interface CoverLetterDashboardSummary {
  totalGenerated: number;
  totalSaved: number;
  totalDownloaded: number;
  lastGeneratedDate?: string;
  recentDocuments: CoverLetterDocument[];
}

export interface GenerateCoverLetterRequest {
  generationMethod: string; // JobDescription, JobListing, Resume
  jobId?: string;
  resumeId?: string;
  jobTitle: string;
  companyName: string;
  jobDescription?: string;
  hiringManagerName?: string;
  companyWebsite?: string;
  jobLocation?: string;
  writingTone: string; // Professional, Confident, Formal, Friendly, Enthusiastic, Concise
  documentLength: string; // Short, Standard, Detailed
  experienceLevel: string; // Fresher, EntryLevel, MidLevel, SeniorLevel
  selectedTemplate: string; // Modern, Professional, Minimal, Corporate
  focusArea: string; // TechnicalSkills, WorkExperience, Projects, Achievements, CareerTransition
}

export interface AiTextEditRequest {
  content: string;
  selectedText?: string;
  actionType: string; // ImproveGrammar, MakeMoreProfessional, Shorten, Expand, ChangeTone, CustomPrompt
  targetTone?: string;
  customInstruction?: string;
}

export interface AiTextEditResult {
  updatedContent: string;
  explanation: string;
}

export interface GenerateRecruiterMessageRequest {
  recruiterName?: string;
  companyName: string;
  jobTitle: string;
  messagePurpose: string; // LinkedInConnection, LinkedInJobApplication, RecruiterFollowUp, HrIntroduction, ReferralRequest, InterviewFollowUp, JobInquiry
  preferredTone: string; // Professional, Confident, Polite, Assertive
  messageLength: string; // Short, Standard
}

export interface RecruiterMessageResult {
  subjectLine?: string;
  messageContent: string;
  characterCount: number;
  purpose: string;
  tone: string;
}

export interface GenerateApplicationEmailRequest {
  recipientName?: string;
  companyName: string;
  jobTitle: string;
  emailType: string; // JobApplication, ResumeSubmission, InternshipApplication, ReferralApplication, RecruiterFollowUp, InterviewThankYou, PostInterviewFollowUp
  preferredTone: string; // Professional, Confident, Formal, Friendly
  includeAttachmentMention?: boolean;
}

export interface ApplicationEmailResult {
  subjectLine: string;
  emailBody: string;
  emailType: string;
  tone: string;
}

export interface JobListingOption {
  id: string;
  jobTitle: string;
  companyName: string;
  location?: string;
  descriptionSnippet?: string;
}

export interface ResumeOption {
  id: string;
  fileName: string;
  versionNumber: number;
  uploadedAt: string;
  isActive: boolean;
}

const mapDoc = (raw: any): CoverLetterDocument => ({
  id: raw.id ?? raw.Id ?? '',
  title: raw.title ?? raw.Title ?? 'Cover Letter',
  documentType: raw.documentType ?? raw.DocumentType ?? 'CoverLetter',
  generationMethod: raw.generationMethod ?? raw.GenerationMethod ?? 'JobDescription',
  jobId: raw.jobId ?? raw.JobId,
  jobTitle: raw.jobTitle ?? raw.JobTitle ?? '',
  companyName: raw.companyName ?? raw.CompanyName ?? '',
  hiringManagerName: raw.hiringManagerName ?? raw.HiringManagerName,
  companyWebsite: raw.companyWebsite ?? raw.CompanyWebsite,
  jobLocation: raw.jobLocation ?? raw.JobLocation,
  content: raw.content ?? raw.Content ?? '',
  subjectLine: raw.subjectLine ?? raw.SubjectLine,
  writingTone: raw.writingTone ?? raw.WritingTone ?? 'Confident',
  documentLength: raw.documentLength ?? raw.DocumentLength ?? 'Standard',
  experienceLevel: raw.experienceLevel ?? raw.ExperienceLevel ?? 'MidLevel',
  selectedTemplate: raw.selectedTemplate ?? raw.SelectedTemplate ?? 'Modern',
  focusArea: raw.focusArea ?? raw.FocusArea ?? 'WorkExperience',
  matchingSkills: raw.matchingSkills ?? raw.MatchingSkills ?? [],
  missingSkills: raw.missingSkills ?? raw.MissingSkills ?? [],
  isSaved: raw.isSaved ?? raw.IsSaved ?? true,
  downloadsCount: raw.downloadsCount ?? raw.DownloadsCount ?? 0,
  createdAt: raw.createdAt ?? raw.CreatedAt ?? new Date().toISOString(),
  updatedAt: raw.updatedAt ?? raw.UpdatedAt,
});

export const coverLetterApi = {
  getDashboardSummary: async (): Promise<CoverLetterDashboardSummary> => {
    const res = await apiClient.get<ApiResponse<any>>('/api/v1/coverletters/dashboard');
    const raw = res.data?.data || res.data || {};
    return {
      totalGenerated: raw.totalGenerated ?? raw.TotalGenerated ?? 0,
      totalSaved: raw.totalSaved ?? raw.TotalSaved ?? 0,
      totalDownloaded: raw.totalDownloaded ?? raw.TotalDownloaded ?? 0,
      lastGeneratedDate: raw.lastGeneratedDate ?? raw.LastGeneratedDate,
      recentDocuments: (raw.recentDocuments ?? raw.RecentDocuments ?? []).map(mapDoc),
    };
  },

  getDocuments: async (search?: string, docType?: string): Promise<CoverLetterDocument[]> => {
    const res = await apiClient.get<ApiResponse<any>>('/api/v1/coverletters', {
      params: { search, docType },
    });
    const list = res.data?.data || res.data || [];
    return list.map(mapDoc);
  },

  getDocumentById: async (id: string): Promise<CoverLetterDocument> => {
    const res = await apiClient.get<ApiResponse<any>>(`/api/v1/coverletters/${id}`);
    const raw = res.data?.data || res.data || {};
    return mapDoc(raw);
  },

  getJobOptions: async (): Promise<JobListingOption[]> => {
    const res = await apiClient.get<ApiResponse<any>>('/api/v1/coverletters/job-options');
    const list = res.data?.data || res.data || [];
    return list.map((j: any) => ({
      id: j.id ?? j.Id,
      jobTitle: j.jobTitle ?? j.JobTitle ?? '',
      companyName: j.companyName ?? j.CompanyName ?? '',
      location: j.location ?? j.Location,
      descriptionSnippet: j.descriptionSnippet ?? j.DescriptionSnippet,
    }));
  },

  getResumeOptions: async (): Promise<ResumeOption[]> => {
    const res = await apiClient.get<ApiResponse<any>>('/api/v1/coverletters/resume-options');
    const list = res.data?.data || res.data || [];
    return list.map((r: any) => ({
      id: r.id ?? r.Id,
      fileName: r.fileName ?? r.FileName ?? '',
      versionNumber: r.versionNumber ?? r.VersionNumber ?? 1,
      uploadedAt: r.uploadedAt ?? r.UploadedAt ?? new Date().toISOString(),
      isActive: r.isActive ?? r.IsActive ?? false,
    }));
  },

  generateCoverLetter: async (req: GenerateCoverLetterRequest): Promise<CoverLetterDocument> => {
    const res = await apiClient.post<ApiResponse<any>>('/api/v1/coverletters/generate', req);
    const raw = res.data?.data || res.data || {};
    return mapDoc(raw);
  },

  aiEditContent: async (req: AiTextEditRequest): Promise<AiTextEditResult> => {
    const res = await apiClient.post<ApiResponse<any>>('/api/v1/coverletters/ai-edit', req);
    const raw = res.data?.data || res.data || {};
    return {
      updatedContent: raw.updatedContent ?? raw.UpdatedContent ?? '',
      explanation: raw.explanation ?? raw.Explanation ?? '',
    };
  },

  generateRecruiterMessage: async (req: GenerateRecruiterMessageRequest): Promise<RecruiterMessageResult> => {
    const res = await apiClient.post<ApiResponse<any>>('/api/v1/coverletters/generate-recruiter-message', req);
    const raw = res.data?.data || res.data || {};
    return {
      subjectLine: raw.subjectLine ?? raw.SubjectLine,
      messageContent: raw.messageContent ?? raw.MessageContent ?? '',
      characterCount: raw.characterCount ?? raw.CharacterCount ?? 0,
      purpose: raw.purpose ?? raw.Purpose ?? '',
      tone: raw.tone ?? raw.Tone ?? '',
    };
  },

  generateApplicationEmail: async (req: GenerateApplicationEmailRequest): Promise<ApplicationEmailResult> => {
    const res = await apiClient.post<ApiResponse<any>>('/api/v1/coverletters/generate-application-email', req);
    const raw = res.data?.data || res.data || {};
    return {
      subjectLine: raw.subjectLine ?? raw.SubjectLine ?? '',
      emailBody: raw.emailBody ?? raw.EmailBody ?? '',
      emailType: raw.emailType ?? raw.EmailType ?? '',
      tone: raw.tone ?? raw.Tone ?? '',
    };
  },

  updateDocument: async (id: string, title: string, content: string, selectedTemplate?: string): Promise<CoverLetterDocument> => {
    const res = await apiClient.put<ApiResponse<any>>(`/api/v1/coverletters/${id}`, {
      title,
      content,
      selectedTemplate,
    });
    const raw = res.data?.data || res.data || {};
    return mapDoc(raw);
  },

  deleteDocument: async (id: string): Promise<boolean> => {
    const res = await apiClient.delete<ApiResponse<any>>(`/api/v1/coverletters/${id}`);
    return res.data?.data ?? true;
  },

  duplicateDocument: async (id: string): Promise<CoverLetterDocument> => {
    const res = await apiClient.post<ApiResponse<any>>(`/api/v1/coverletters/${id}/duplicate`);
    const raw = res.data?.data || res.data || {};
    return mapDoc(raw);
  },

  incrementDownload: async (id: string): Promise<void> => {
    await apiClient.post(`/api/v1/coverletters/${id}/download`);
  },
};

