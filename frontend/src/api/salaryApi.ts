import { apiClient } from './apiClient';
import type { ApiResponse } from '../types';

export interface TopRoleSalary {
  roleTitle: string;
  averageSalary: number;
  maxSalary: number;
  experienceRange: string;
}

export interface TopCompanySalary {
  companyName: string;
  companyTier: string;
  averageSalary: number;
  maxSalary: number;
  sampleCount: number;
}

export interface ExperienceProgression {
  level: string;
  experienceRange: string;
  medianSalary: number;
  topTierSalary: number;
}

export interface SalaryDashboardSummary {
  expectedSalary: number;
  currentSalary?: number;
  marketAverageSalary: number;
  highestMarketSalary: number;
  lowestMarketSalary: number;
  salaryGrowthPotentialPercent: number;
  currency: string;
  topRoles: TopRoleSalary[];
  topCompanies: TopCompanySalary[];
  experienceGrowthLadders: ExperienceProgression[];
}

export interface SalaryCalculationFactor {
  factorName: string;
  impactDescription: string;
  valueFormatted: string;
}

export interface ExpectedSalaryCalculationRequest {
  currentRole: string;
  targetRole: string;
  totalExperienceYears: number;
  currentCtc?: number;
  currentInHand?: number;
  expectedCtc?: number;
  preferredLocation: string;
  technicalSkills: string;
  industry: string;
  employmentType: string;
}

export interface ExpectedSalaryCalculationResult {
  recommendedExpectedSalary: number;
  minimumAcceptableSalary: number;
  averageMarketSalary: number;
  maximumPotentialSalary: number;
  estimatedSalaryHikePercentage: number;
  explanation: string;
  factors: SalaryCalculationFactor[];
}

export interface MarketSalaryQuery {
  role?: string;
  experienceLevel?: string;
  location?: string;
  industry?: string;
  skills?: string;
}

export interface MarketSalaryComparison {
  id: string;
  roleTitle: string;
  experienceRange: string;
  location: string;
  industry: string;
  techSkills: string;
  minSalary: number;
  averageSalary: number;
  medianSalary: number;
  maxSalary: number;
  percentile25: number;
  percentile75: number;
  percentile90: number;
  sampleSize: number;
  dataSource: string;
  lastUpdated: string;
}

export interface CompanySalaryRecord {
  id: string;
  companyName: string;
  companyTier: string;
  roleTitle: string;
  experienceRange: string;
  minSalary: number;
  averageSalary: number;
  maxSalary: number;
  location: string;
  sampleSize: number;
  dataSource: string;
  isVerified: boolean;
  lastUpdated: string;
}

export interface EmployerObjection {
  objection: string;
  recommendedResponse: string;
}

export interface NegotiationMessages {
  email: string;
  linkedIn: string;
  whatsApp: string;
  hrDiscussionScript: string;
}

export interface AiSalaryNegotiationRequest {
  offeredCtc: number;
  companyName: string;
  jobRole: string;
  currentCtc?: number;
  expectedCtc: number;
  yearsOfExperience: number;
  skills?: string;
  competingOffers?: string;
  preferredTone?: string;
}

export interface AiSalaryNegotiationResult {
  offeredCtc: number;
  recommendedCounterOffer: number;
  negotiationRangeMin: number;
  negotiationRangeMax: number;
  minimumAcceptablePackage: number;
  suggestedSalaryHikePercentage: number;
  personalizedStrategy: string;
  supportingReasons: string[];
  employerObjections: EmployerObjection[];
  messages: NegotiationMessages;
  selectedTone: string;
}

export interface SalaryBreakdownRequest {
  annualCtc: number;
  isMetroCity?: boolean;
  capProvidentFund?: boolean;
  taxRegime?: string;
}

export interface TaxRegimeComparison {
  newRegimeTaxAnnual: number;
  oldRegimeTaxAnnual: number;
  annualSavings: number;
  recommendedRegime: string;
  adviceNote: string;
}

export interface SalaryBreakdownResult {
  annualCtc: number;
  monthlyGrossSalary: number;
  estimatedMonthlyInHand: number;
  annualInHand: number;
  basicSalaryAnnual: number;
  basicSalaryMonthly: number;
  hraAnnual: number;
  hraMonthly: number;
  specialAllowanceAnnual: number;
  specialAllowanceMonthly: number;
  employeePfAnnual: number;
  employeePfMonthly: number;
  employerPfAnnual: number;
  employerPfMonthly: number;
  gratuityAnnual: number;
  professionalTaxAnnual: number;
  professionalTaxMonthly: number;
  incomeTaxAnnual: number;
  incomeTaxMonthly: number;
  effectiveTaxRatePercent: number;
  selectedTaxRegime: string;
  taxRegimeComparison: TaxRegimeComparison;
  disclaimer: string;
}

export interface UserSalaryProfile {
  userId: string;
  currentRole: string;
  targetRole: string;
  totalExperienceYears: number;
  currentCtc?: number;
  currentInHand?: number;
  expectedCtc?: number;
  preferredLocation?: string;
  technicalSkills?: string;
  industry?: string;
  employmentType?: string;
  lastUpdated?: string;
}

export const salaryApi = {
  getDashboardSummary: async (): Promise<SalaryDashboardSummary> => {
    const res = await apiClient.get<ApiResponse<any>>('/api/v1/salary/dashboard');
    const raw = res.data?.data || res.data || {};
    return {
      expectedSalary: raw.expectedSalary ?? raw.ExpectedSalary ?? 1800000,
      currentSalary: raw.currentSalary ?? raw.CurrentSalary,
      marketAverageSalary: raw.marketAverageSalary ?? raw.MarketAverageSalary ?? 1550000,
      highestMarketSalary: raw.highestMarketSalary ?? raw.HighestMarketSalary ?? 4800000,
      lowestMarketSalary: raw.lowestMarketSalary ?? raw.LowestMarketSalary ?? 450000,
      salaryGrowthPotentialPercent: raw.salaryGrowthPotentialPercent ?? raw.SalaryGrowthPotentialPercent ?? 35.5,
      currency: raw.currency ?? raw.Currency ?? 'INR',
      topRoles: (raw.topRoles ?? raw.TopRoles ?? []).map((r: any) => ({
        roleTitle: r.roleTitle ?? r.RoleTitle ?? '',
        averageSalary: r.averageSalary ?? r.AverageSalary ?? 0,
        maxSalary: r.maxSalary ?? r.MaxSalary ?? 0,
        experienceRange: r.experienceRange ?? r.ExperienceRange ?? '',
      })),
      topCompanies: (raw.topCompanies ?? raw.TopCompanies ?? []).map((c: any) => ({
        companyName: c.companyName ?? c.CompanyName ?? '',
        companyTier: c.companyTier ?? c.CompanyTier ?? '',
        averageSalary: c.averageSalary ?? c.AverageSalary ?? 0,
        maxSalary: c.maxSalary ?? c.MaxSalary ?? 0,
        sampleCount: c.sampleCount ?? c.SampleCount ?? 0,
      })),
      experienceGrowthLadders: (raw.experienceGrowthLadders ?? raw.ExperienceGrowthLadders ?? []).map((l: any) => ({
        level: l.level ?? l.Level ?? '',
        experienceRange: l.experienceRange ?? l.ExperienceRange ?? '',
        medianSalary: l.medianSalary ?? l.MedianSalary ?? 0,
        topTierSalary: l.topTierSalary ?? l.TopTierSalary ?? 0,
      })),
    };
  },

  calculateExpectedSalary: async (req: ExpectedSalaryCalculationRequest): Promise<ExpectedSalaryCalculationResult> => {
    const res = await apiClient.post<ApiResponse<any>>('/api/v1/salary/calculate-expected', req);
    const raw = res.data?.data || res.data || {};
    return {
      recommendedExpectedSalary: raw.recommendedExpectedSalary ?? raw.RecommendedExpectedSalary ?? 0,
      minimumAcceptableSalary: raw.minimumAcceptableSalary ?? raw.MinimumAcceptableSalary ?? 0,
      averageMarketSalary: raw.averageMarketSalary ?? raw.AverageMarketSalary ?? 0,
      maximumPotentialSalary: raw.maximumPotentialSalary ?? raw.MaximumPotentialSalary ?? 0,
      estimatedSalaryHikePercentage: raw.estimatedSalaryHikePercentage ?? raw.EstimatedSalaryHikePercentage ?? 0,
      explanation: raw.explanation ?? raw.Explanation ?? '',
      factors: (raw.factors ?? raw.Factors ?? []).map((f: any) => ({
        factorName: f.factorName ?? f.FactorName ?? '',
        impactDescription: f.impactDescription ?? f.ImpactDescription ?? '',
        valueFormatted: f.valueFormatted ?? f.ValueFormatted ?? '',
      })),
    };
  },

  getMarketComparisons: async (query?: MarketSalaryQuery): Promise<MarketSalaryComparison[]> => {
    const res = await apiClient.get<ApiResponse<any>>('/api/v1/salary/market-comparisons', { params: query });
    const raw = res.data?.data || res.data || [];
    return raw.map((item: any) => ({
      id: item.id ?? item.Id ?? '',
      roleTitle: item.roleTitle ?? item.RoleTitle ?? '',
      experienceRange: item.experienceRange ?? item.ExperienceRange ?? '',
      location: item.location ?? item.Location ?? '',
      industry: item.industry ?? item.Industry ?? '',
      techSkills: item.techSkills ?? item.TechSkills ?? '',
      minSalary: item.minSalary ?? item.MinSalary ?? 0,
      averageSalary: item.averageSalary ?? item.AverageSalary ?? 0,
      medianSalary: item.medianSalary ?? item.MedianSalary ?? 0,
      maxSalary: item.maxSalary ?? item.MaxSalary ?? 0,
      percentile25: item.percentile25 ?? item.Percentile25 ?? 0,
      percentile75: item.percentile75 ?? item.Percentile75 ?? 0,
      percentile90: item.percentile90 ?? item.Percentile90 ?? 0,
      sampleSize: item.sampleSize ?? item.SampleSize ?? 0,
      dataSource: item.dataSource ?? item.DataSource ?? '',
      lastUpdated: item.lastUpdated ?? item.LastUpdated ?? new Date().toISOString(),
    }));
  },

  getCompanies: async (company?: string, role?: string, location?: string): Promise<CompanySalaryRecord[]> => {
    const res = await apiClient.get<ApiResponse<any>>('/api/v1/salary/companies', {
      params: { company, role, location },
    });
    const raw = res.data?.data || res.data || [];
    return raw.map((item: any) => ({
      id: item.id ?? item.Id ?? '',
      companyName: item.companyName ?? item.CompanyName ?? '',
      companyTier: item.companyTier ?? item.CompanyTier ?? '',
      roleTitle: item.roleTitle ?? item.RoleTitle ?? '',
      experienceRange: item.experienceRange ?? item.ExperienceRange ?? '',
      minSalary: item.minSalary ?? item.MinSalary ?? 0,
      averageSalary: item.averageSalary ?? item.AverageSalary ?? 0,
      maxSalary: item.maxSalary ?? item.MaxSalary ?? 0,
      location: item.location ?? item.Location ?? '',
      sampleSize: item.sampleSize ?? item.SampleSize ?? 0,
      dataSource: item.dataSource ?? item.DataSource ?? '',
      isVerified: item.isVerified ?? item.IsVerified ?? true,
      lastUpdated: item.lastUpdated ?? item.LastUpdated ?? new Date().toISOString(),
    }));
  },

  generateNegotiationStrategy: async (req: AiSalaryNegotiationRequest): Promise<AiSalaryNegotiationResult> => {
    const res = await apiClient.post<ApiResponse<any>>('/api/v1/salary/negotiate', req);
    const raw = res.data?.data || res.data || {};
    return {
      offeredCtc: raw.offeredCtc ?? raw.OfferedCtc ?? 0,
      recommendedCounterOffer: raw.recommendedCounterOffer ?? raw.RecommendedCounterOffer ?? 0,
      negotiationRangeMin: raw.negotiationRangeMin ?? raw.NegotiationRangeMin ?? 0,
      negotiationRangeMax: raw.negotiationRangeMax ?? raw.NegotiationRangeMax ?? 0,
      minimumAcceptablePackage: raw.minimumAcceptablePackage ?? raw.MinimumAcceptablePackage ?? 0,
      suggestedSalaryHikePercentage: raw.suggestedSalaryHikePercentage ?? raw.SuggestedSalaryHikePercentage ?? 0,
      personalizedStrategy: raw.personalizedStrategy ?? raw.PersonalizedStrategy ?? '',
      supportingReasons: raw.supportingReasons ?? raw.SupportingReasons ?? [],
      employerObjections: (raw.employerObjections ?? raw.EmployerObjections ?? []).map((o: any) => ({
        objection: o.objection ?? o.Objection ?? '',
        recommendedResponse: o.recommendedResponse ?? o.RecommendedResponse ?? '',
      })),
      messages: {
        email: raw.messages?.email ?? raw.Messages?.Email ?? '',
        linkedIn: raw.messages?.linkedIn ?? raw.Messages?.LinkedIn ?? '',
        whatsApp: raw.messages?.whatsApp ?? raw.Messages?.WhatsApp ?? '',
        hrDiscussionScript: raw.messages?.hrDiscussionScript ?? raw.Messages?.HrDiscussionScript ?? '',
      },
      selectedTone: raw.selectedTone ?? raw.SelectedTone ?? 'Confident',
    };
  },

  calculateBreakdown: async (req: SalaryBreakdownRequest): Promise<SalaryBreakdownResult> => {
    const res = await apiClient.post<ApiResponse<any>>('/api/v1/salary/breakdown', req);
    const raw = res.data?.data || res.data || {};
    return {
      annualCtc: raw.annualCtc ?? raw.AnnualCtc ?? 0,
      monthlyGrossSalary: raw.monthlyGrossSalary ?? raw.MonthlyGrossSalary ?? 0,
      estimatedMonthlyInHand: raw.estimatedMonthlyInHand ?? raw.EstimatedMonthlyInHand ?? 0,
      annualInHand: raw.annualInHand ?? raw.AnnualInHand ?? 0,
      basicSalaryAnnual: raw.basicSalaryAnnual ?? raw.BasicSalaryAnnual ?? 0,
      basicSalaryMonthly: raw.basicSalaryMonthly ?? raw.BasicSalaryMonthly ?? 0,
      hraAnnual: raw.hraAnnual ?? raw.HraAnnual ?? 0,
      hraMonthly: raw.hraMonthly ?? raw.HraMonthly ?? 0,
      specialAllowanceAnnual: raw.specialAllowanceAnnual ?? raw.SpecialAllowanceAnnual ?? 0,
      specialAllowanceMonthly: raw.specialAllowanceMonthly ?? raw.SpecialAllowanceMonthly ?? 0,
      employeePfAnnual: raw.employeePfAnnual ?? raw.EmployeePfAnnual ?? 0,
      employeePfMonthly: raw.employeePfMonthly ?? raw.EmployeePfMonthly ?? 0,
      employerPfAnnual: raw.employerPfAnnual ?? raw.EmployerPfAnnual ?? 0,
      employerPfMonthly: raw.employerPfMonthly ?? raw.EmployerPfMonthly ?? 0,
      gratuityAnnual: raw.gratuityAnnual ?? raw.GratuityAnnual ?? 0,
      professionalTaxAnnual: raw.professionalTaxAnnual ?? raw.ProfessionalTaxAnnual ?? 0,
      professionalTaxMonthly: raw.professionalTaxMonthly ?? raw.ProfessionalTaxMonthly ?? 0,
      incomeTaxAnnual: raw.incomeTaxAnnual ?? raw.IncomeTaxAnnual ?? 0,
      incomeTaxMonthly: raw.incomeTaxMonthly ?? raw.IncomeTaxMonthly ?? 0,
      effectiveTaxRatePercent: raw.effectiveTaxRatePercent ?? raw.EffectiveTaxRatePercent ?? 0,
      selectedTaxRegime: raw.selectedTaxRegime ?? raw.SelectedTaxRegime ?? 'New',
      taxRegimeComparison: {
        newRegimeTaxAnnual: raw.taxRegimeComparison?.newRegimeTaxAnnual ?? raw.TaxRegimeComparison?.NewRegimeTaxAnnual ?? 0,
        oldRegimeTaxAnnual: raw.taxRegimeComparison?.oldRegimeTaxAnnual ?? raw.TaxRegimeComparison?.OldRegimeTaxAnnual ?? 0,
        annualSavings: raw.taxRegimeComparison?.annualSavings ?? raw.TaxRegimeComparison?.AnnualSavings ?? 0,
        recommendedRegime: raw.taxRegimeComparison?.recommendedRegime ?? raw.TaxRegimeComparison?.RecommendedRegime ?? 'New',
        adviceNote: raw.taxRegimeComparison?.adviceNote ?? raw.TaxRegimeComparison?.AdviceNote ?? '',
      },
      disclaimer: raw.disclaimer ?? raw.Disclaimer ?? '',
    };
  },

  getUserProfile: async (): Promise<UserSalaryProfile> => {
    const res = await apiClient.get<ApiResponse<any>>('/api/v1/salary/profile');
    const raw = res.data?.data || res.data || {};
    return {
      userId: raw.userId ?? raw.UserId ?? '',
      currentRole: raw.currentRole ?? raw.CurrentRole ?? 'Software Engineer',
      targetRole: raw.targetRole ?? raw.TargetRole ?? 'Full Stack Developer',
      totalExperienceYears: raw.totalExperienceYears ?? raw.TotalExperienceYears ?? 3,
      currentCtc: raw.currentCtc ?? raw.CurrentCtc,
      currentInHand: raw.currentInHand ?? raw.CurrentInHand,
      expectedCtc: raw.expectedCtc ?? raw.ExpectedCtc,
      preferredLocation: raw.preferredLocation ?? raw.PreferredLocation ?? 'Bengaluru',
      technicalSkills: raw.technicalSkills ?? raw.TechnicalSkills ?? '',
      industry: raw.industry ?? raw.Industry ?? 'Product & SaaS',
      employmentType: raw.employmentType ?? raw.EmploymentType ?? 'Full-Time',
      lastUpdated: raw.lastUpdated ?? raw.LastUpdated,
    };
  },

  saveUserProfile: async (profile: UserSalaryProfile): Promise<UserSalaryProfile> => {
    const res = await apiClient.post<ApiResponse<any>>('/api/v1/salary/profile', profile);
    return res.data?.data || res.data;
  },
};

