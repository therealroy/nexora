import { apiClient } from './apiClient';
import type { ApiResponse } from '../types';

export interface CareerAssessmentRequest {
  currentRole: string;
  targetRole: string;
  careerStatus: string; // Student, Fresher, Experienced, CareerTransition
  experienceYears: number;
  educationLevel: string;
  preferredIndustry: string;
  currentSkills: string[];
  currentSalaryInr?: number;
  expectedSalaryInr?: number;
  dailyHoursAvailable: number;
}

export interface CareerRoadmapTaskItem {
  id: string;
  text: string;
  isCompleted: boolean;
  category?: string;
}

export interface CareerRoadmapPhase {
  id: string;
  phaseNumber: number;
  title: string;
  duration: string;
  description: string;
  milestoneGoal: string;
  isCompleted: boolean;
  progressPercent: number;
  tasks: CareerRoadmapTaskItem[];
  projects: string[];
  topics: string[];
}

export interface CareerRoadmapCertification {
  name: string;
  provider: string;
  level: string;
  url: string;
}

export interface CareerRoadmapCourse {
  title: string;
  platform: string;
  focusArea: string;
  estimatedHours: string;
}

export interface CareerRoadmapProject {
  title: string;
  difficulty: string;
  description: string;
  techStack: string[];
  keyDeliverable: string;
}

export interface RoadmapJobRecommendation {
  id: string;
  jobTitle: string;
  companyName: string;
  location?: string;
  matchScorePercent: number;
  matchingSkills: string[];
  missingSkills: string[];
  salaryRange?: string;
}

export interface CareerRoadmap {
  id: string;
  title: string;
  currentRole: string;
  targetRole: string;
  careerStatus: string;
  experienceYears: number;
  educationLevel: string;
  preferredIndustry: string;
  currentSalaryInr?: number;
  expectedSalaryInr?: number;
  dailyHoursAvailable: number;
  totalDurationMonths: number;
  overallProgressPercent: number;
  jobReadinessScore: number;
  currentPhaseNumber: number;
  currentSkills: string[];
  missingSkills: string[];
  requiredTechStack: string[];
  recommendedCertifications: CareerRoadmapCertification[];
  recommendedCourses: CareerRoadmapCourse[];
  recommendedProjects: CareerRoadmapProject[];
  interviewTopics: string[];
  jobStrategy?: string;
  nextPriorityAction?: string;
  isActive: boolean;
  createdAt: string;
  phases: CareerRoadmapPhase[];
  recommendedJobs: RoadmapJobRecommendation[];
}

export interface CareerRoadmapSummary {
  hasActiveRoadmap: boolean;
  activeRoadmap?: CareerRoadmap;
  totalRoadmapsCreated: number;
  overallCompletionPercent: number;
  jobReadinessScore: number;
  skillsAcquiredCount: number;
  skillsRemainingCount: number;
  projectsCompletedCount: number;
  nextRecommendedTask: string;
}

const mapPhase = (p: any): CareerRoadmapPhase => ({
  id: p.id ?? p.Id ?? '',
  phaseNumber: p.phaseNumber ?? p.PhaseNumber ?? 1,
  title: p.title ?? p.Title ?? '',
  duration: p.duration ?? p.Duration ?? '',
  description: p.description ?? p.Description ?? '',
  milestoneGoal: p.milestoneGoal ?? p.MilestoneGoal ?? '',
  isCompleted: p.isCompleted ?? p.IsCompleted ?? false,
  progressPercent: p.progressPercent ?? p.ProgressPercent ?? 0,
  tasks: (p.tasks ?? p.Tasks ?? []).map((t: any) => ({
    id: t.id ?? t.Id ?? '',
    text: t.text ?? t.Text ?? '',
    isCompleted: t.isCompleted ?? t.IsCompleted ?? false,
    category: t.category ?? t.Category,
  })),
  projects: p.projects ?? p.Projects ?? [],
  topics: p.topics ?? p.Topics ?? [],
});

const mapRoadmap = (r: any): CareerRoadmap => ({
  id: r.id ?? r.Id ?? '',
  title: r.title ?? r.Title ?? '',
  currentRole: r.currentRole ?? r.CurrentRole ?? '',
  targetRole: r.targetRole ?? r.TargetRole ?? '',
  careerStatus: r.careerStatus ?? r.CareerStatus ?? 'Experienced',
  experienceYears: r.experienceYears ?? r.ExperienceYears ?? 0,
  educationLevel: r.educationLevel ?? r.EducationLevel ?? '',
  preferredIndustry: r.preferredIndustry ?? r.PreferredIndustry ?? '',
  currentSalaryInr: r.currentSalaryInr ?? r.CurrentSalaryInr,
  expectedSalaryInr: r.expectedSalaryInr ?? r.ExpectedSalaryInr,
  dailyHoursAvailable: r.dailyHoursAvailable ?? r.DailyHoursAvailable ?? 2,
  totalDurationMonths: r.totalDurationMonths ?? r.TotalDurationMonths ?? 6,
  overallProgressPercent: r.overallProgressPercent ?? r.OverallProgressPercent ?? 0,
  jobReadinessScore: r.jobReadinessScore ?? r.JobReadinessScore ?? 35,
  currentPhaseNumber: r.currentPhaseNumber ?? r.CurrentPhaseNumber ?? 1,
  currentSkills: r.currentSkills ?? r.CurrentSkills ?? [],
  missingSkills: r.missingSkills ?? r.MissingSkills ?? [],
  requiredTechStack: r.requiredTechStack ?? r.RequiredTechStack ?? [],
  recommendedCertifications: (r.recommendedCertifications ?? r.RecommendedCertifications ?? []).map((c: any) => ({
    name: c.name ?? c.Name ?? '',
    provider: c.provider ?? c.Provider ?? '',
    level: c.level ?? c.Level ?? 'Intermediate',
    url: c.url ?? c.Url ?? '',
  })),
  recommendedCourses: (r.recommendedCourses ?? r.RecommendedCourses ?? []).map((co: any) => ({
    title: co.title ?? co.Title ?? '',
    platform: co.platform ?? co.Platform ?? '',
    focusArea: co.focusArea ?? co.FocusArea ?? '',
    estimatedHours: co.estimatedHours ?? co.EstimatedHours ?? '',
  })),
  recommendedProjects: (r.recommendedProjects ?? r.RecommendedProjects ?? []).map((pr: any) => ({
    title: pr.title ?? pr.Title ?? '',
    difficulty: pr.difficulty ?? pr.Difficulty ?? 'Intermediate',
    description: pr.description ?? pr.Description ?? '',
    techStack: pr.techStack ?? pr.TechStack ?? [],
    keyDeliverable: pr.keyDeliverable ?? pr.KeyDeliverable ?? '',
  })),
  interviewTopics: r.interviewTopics ?? r.InterviewTopics ?? [],
  jobStrategy: r.jobStrategy ?? r.JobStrategy,
  nextPriorityAction: r.nextPriorityAction ?? r.NextPriorityAction,
  isActive: r.isActive ?? r.IsActive ?? true,
  createdAt: r.createdAt ?? r.CreatedAt ?? new Date().toISOString(),
  phases: (r.phases ?? r.Phases ?? []).map(mapPhase),
  recommendedJobs: (r.recommendedJobs ?? r.RecommendedJobs ?? []).map((j: any) => ({
    id: j.id ?? j.Id ?? '',
    jobTitle: j.jobTitle ?? j.JobTitle ?? '',
    companyName: j.companyName ?? j.CompanyName ?? '',
    location: j.location ?? j.Location,
    matchScorePercent: j.matchScorePercent ?? j.MatchScorePercent ?? 0,
    matchingSkills: j.matchingSkills ?? j.MatchingSkills ?? [],
    missingSkills: j.missingSkills ?? j.MissingSkills ?? [],
    salaryRange: j.salaryRange ?? j.SalaryRange,
  })),
});

export const careerRoadmapApi = {
  getSummary: async (): Promise<CareerRoadmapSummary> => {
    const res = await apiClient.get<ApiResponse<any>>('/api/v1/career-roadmap/summary');
    const raw = res.data?.data || res.data || {};
    return {
      hasActiveRoadmap: raw.hasActiveRoadmap ?? raw.HasActiveRoadmap ?? false,
      activeRoadmap: raw.activeRoadmap || raw.ActiveRoadmap ? mapRoadmap(raw.activeRoadmap || raw.ActiveRoadmap) : undefined,
      totalRoadmapsCreated: raw.totalRoadmapsCreated ?? raw.TotalRoadmapsCreated ?? 0,
      overallCompletionPercent: raw.overallCompletionPercent ?? raw.OverallCompletionPercent ?? 0,
      jobReadinessScore: raw.jobReadinessScore ?? raw.JobReadinessScore ?? 0,
      skillsAcquiredCount: raw.skillsAcquiredCount ?? raw.SkillsAcquiredCount ?? 0,
      skillsRemainingCount: raw.skillsRemainingCount ?? raw.SkillsRemainingCount ?? 0,
      projectsCompletedCount: raw.projectsCompletedCount ?? raw.ProjectsCompletedCount ?? 0,
      nextRecommendedTask: raw.nextRecommendedTask ?? raw.NextRecommendedTask ?? '',
    };
  },

  getActiveRoadmap: async (): Promise<CareerRoadmap | null> => {
    const res = await apiClient.get<ApiResponse<any>>('/api/v1/career-roadmap/active');
    const raw = res.data?.data || res.data;
    return raw ? mapRoadmap(raw) : null;
  },

  getAllRoadmaps: async (): Promise<CareerRoadmap[]> => {
    const res = await apiClient.get<ApiResponse<any>>('/api/v1/career-roadmap/all');
    const list = res.data?.data || res.data || [];
    return list.map(mapRoadmap);
  },

  getRoadmapById: async (id: string): Promise<CareerRoadmap> => {
    const res = await apiClient.get<ApiResponse<any>>(`/api/v1/career-roadmap/${id}`);
    const raw = res.data?.data || res.data || {};
    return mapRoadmap(raw);
  },

  generateRoadmap: async (req: CareerAssessmentRequest): Promise<CareerRoadmap> => {
    const res = await apiClient.post<ApiResponse<any>>('/api/v1/career-roadmap/generate', req);
    const raw = res.data?.data || res.data || {};
    return mapRoadmap(raw);
  },

  toggleTask: async (roadmapId: string, taskId: string, isCompleted: boolean): Promise<CareerRoadmap> => {
    const res = await apiClient.post<ApiResponse<any>>(`/api/v1/career-roadmap/${roadmapId}/tasks/toggle`, {
      taskId,
      isCompleted,
    });
    const raw = res.data?.data || res.data || {};
    return mapRoadmap(raw);
  },

  setActiveRoadmap: async (roadmapId: string): Promise<boolean> => {
    const res = await apiClient.post<ApiResponse<any>>(`/api/v1/career-roadmap/${roadmapId}/activate`);
    return res.data?.data ?? true;
  },

  deleteRoadmap: async (roadmapId: string): Promise<boolean> => {
    const res = await apiClient.delete<ApiResponse<any>>(`/api/v1/career-roadmap/${roadmapId}`);
    return res.data?.data ?? true;
  },

  getSuggestedTargetRoles: async (): Promise<string[]> => {
    const res = await apiClient.get<ApiResponse<any>>('/api/v1/career-roadmap/target-roles');
    return res.data?.data || res.data || [];
  },

  getMatchingJobs: async (roadmapId: string): Promise<RoadmapJobRecommendation[]> => {
    const res = await apiClient.get<ApiResponse<any>>(`/api/v1/career-roadmap/${roadmapId}/matching-jobs`);
    const list = res.data?.data || res.data || [];
    return list.map((j: any) => ({
      id: j.id ?? j.Id ?? '',
      jobTitle: j.jobTitle ?? j.JobTitle ?? '',
      companyName: j.companyName ?? j.CompanyName ?? '',
      location: j.location ?? j.Location,
      matchScorePercent: j.matchScorePercent ?? j.MatchScorePercent ?? 0,
      matchingSkills: j.matchingSkills ?? j.MatchingSkills ?? [],
      missingSkills: j.missingSkills ?? j.MissingSkills ?? [],
      salaryRange: j.salaryRange ?? j.SalaryRange,
    }));
  },
};

