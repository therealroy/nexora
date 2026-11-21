import React, { useEffect, useState, useMemo } from 'react';
import {
  TrendingUp,
  DollarSign,
  Calculator,
  Building2,
  Sparkles,
  BarChart3,
  PieChart,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Download,
  RefreshCw,
  Search,
  Filter,
  Shield,
  Briefcase,
  MapPin,
  Layers,
  ChevronRight,
  Info,
  Sliders,
  Send,
  MessageSquare,
  Mail,
  Smartphone,
  PhoneCall,
  UserCheck,
  Percent,
  Coins
} from 'lucide-react';
import { salaryApi } from '../api/salaryApi';
import { showErrorAlert, showToast } from '../utils/sweetAlert';
import type {
  SalaryDashboardSummary,
  ExpectedSalaryCalculationRequest,
  ExpectedSalaryCalculationResult,
  MarketSalaryComparison,
  CompanySalaryRecord,
  AiSalaryNegotiationRequest,
  AiSalaryNegotiationResult,
  SalaryBreakdownRequest,
  SalaryBreakdownResult,
  UserSalaryProfile
} from '../api/salaryApi';
import { useAuth } from '../auth/AuthContext';
import { useBranding } from '../context/BrandingContext';

export const SalaryInsightsPage: React.FC = () => {
  const { user } = useAuth();
  const { branding } = useBranding();

  // Navigation tabs
  type ActiveTab = 'overview' | 'calculator' | 'market' | 'companies' | 'negotiation' | 'breakdown';
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');

  // Currency switcher
  const [currency, setCurrency] = useState<'INR' | 'USD' | 'EUR'>('INR');
  const currencyRate = currency === 'USD' ? 0.012 : currency === 'EUR' ? 0.011 : 1.0;
  const currencySymbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : '₹';

  // Global loading and error states
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // 1. Dashboard summary
  const [summary, setSummary] = useState<SalaryDashboardSummary | null>(null);

  // 2. Expected Salary Calculator state
  const [calcForm, setCalcForm] = useState<ExpectedSalaryCalculationRequest>({
    currentRole: 'Full Stack Developer',
    targetRole: 'Senior Full Stack Developer',
    totalExperienceYears: 3.5,
    currentCtc: 1200000,
    currentInHand: 85000,
    expectedCtc: 1800000,
    preferredLocation: 'Bengaluru',
    technicalSkills: 'React, TypeScript, .NET Core, Microservices, PostgreSQL, Docker',
    industry: 'Product & SaaS',
    employmentType: 'Full-Time'
  });
  const [calcLoading, setCalcLoading] = useState<boolean>(false);
  const [calcResult, setCalcResult] = useState<ExpectedSalaryCalculationResult | null>(null);

  // 3. Market Comparisons state
  const [marketBenchmarks, setMarketBenchmarks] = useState<MarketSalaryComparison[]>([]);
  const [marketSearchRole, setMarketSearchRole] = useState<string>('');
  const [marketLocationFilter, setMarketLocationFilter] = useState<string>('All');
  const [marketIndustryFilter, setMarketIndustryFilter] = useState<string>('All');

  // 4. Company Comparisons state
  const [companies, setCompanies] = useState<CompanySalaryRecord[]>([]);
  const [companySearch, setCompanySearch] = useState<string>('');
  const [selectedCompaniesForCompare, setSelectedCompaniesForCompare] = useState<string[]>([
    'TCS',
    'Infosys',
    'Amazon',
    'Swiggy'
  ]);

  // 5. AI Negotiation Assistant state
  const [negForm, setNegForm] = useState<AiSalaryNegotiationRequest>({
    offeredCtc: 1600000,
    companyName: 'TechCorp Solutions',
    jobRole: 'Senior Full Stack Engineer',
    currentCtc: 1200000,
    expectedCtc: 1850000,
    yearsOfExperience: 4,
    skills: 'React, TypeScript, Microservices, System Architecture, AWS',
    competingOffers: 'FinTech Startup (₹17.5 LPA offer in hand)',
    preferredTone: 'Confident'
  });
  const [negLoading, setNegLoading] = useState<boolean>(false);
  const [negResult, setNegResult] = useState<AiSalaryNegotiationResult | null>(null);
  const [activeMessageChannel, setActiveMessageChannel] = useState<'email' | 'linkedIn' | 'whatsApp' | 'script'>('email');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // 6. Salary In-Hand Breakdown Calculator state
  const [breakdownForm, setBreakdownForm] = useState<SalaryBreakdownRequest>({
    annualCtc: 1500000,
    isMetroCity: true,
    capProvidentFund: false,
    taxRegime: 'New'
  });
  const [breakdownLoading, setBreakdownLoading] = useState<boolean>(false);
  const [breakdownResult, setBreakdownResult] = useState<SalaryBreakdownResult | null>(null);

  // Load initial data
  const loadInitialData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [summaryRes, marketRes, compRes, userProfRes] = await Promise.all([
        salaryApi.getDashboardSummary(),
        salaryApi.getMarketComparisons(),
        salaryApi.getCompanies(),
        salaryApi.getUserProfile().catch(() => null)
      ]);

      setSummary(summaryRes);
      setMarketBenchmarks(marketRes);
      setCompanies(compRes);

      if (userProfRes) {
        setCalcForm(prev => ({
          ...prev,
          currentRole: userProfRes.currentRole || prev.currentRole,
          targetRole: userProfRes.targetRole || prev.targetRole,
          totalExperienceYears: userProfRes.totalExperienceYears || prev.totalExperienceYears,
          currentCtc: userProfRes.currentCtc || prev.currentCtc,
          currentInHand: userProfRes.currentInHand || prev.currentInHand,
          expectedCtc: userProfRes.expectedCtc || prev.expectedCtc,
          preferredLocation: userProfRes.preferredLocation || prev.preferredLocation,
          technicalSkills: userProfRes.technicalSkills || prev.technicalSkills,
          industry: userProfRes.industry || prev.industry,
          employmentType: userProfRes.employmentType || prev.employmentType
        }));
      }

      // Initial salary breakdown
      const initialBreakdown = await salaryApi.calculateBreakdown(breakdownForm);
      setBreakdownResult(initialBreakdown);
    } catch (err: any) {
      console.error('Failed to load salary insights:', err);
      setError(err?.response?.data?.message || err.message || 'Failed to load salary data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  // Format currency helper
  const fmt = (amountInInr: number) => {
    const val = amountInInr * currencyRate;
    if (currency === 'INR') {
      if (val >= 10000000) {
        return `₹${(val / 10000000).toFixed(2)} Cr`;
      }
      if (val >= 100000) {
        return `₹${(val / 100000).toFixed(2)} LPA`;
      }
      return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);
    }
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
      maximumFractionDigits: 0
    }).format(val);
  };

  const fmtFull = (amountInInr: number) => {
    const val = amountInInr * currencyRate;
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: currency,
      maximumFractionDigits: 0
    }).format(val);
  };

  // Handle Expected Salary Calculation
  const handleCalculateExpected = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    try {
      setCalcLoading(true);
      const res = await salaryApi.calculateExpectedSalary(calcForm);
      setCalcResult(res);
      showToast('Expected salary calculated!');
    } catch (err: any) {
      showErrorAlert('Calculation Failed', err.message || 'Unknown error');
    } finally {
      setCalcLoading(false);
    }
  };

  // Handle AI Negotiation Generation
  const handleGenerateNegotiation = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    try {
      setNegLoading(true);
      const res = await salaryApi.generateNegotiationStrategy(negForm);
      setNegResult(res);
      showToast('Negotiation strategy ready!');
    } catch (err: any) {
      showErrorAlert('Generation Failed', err.message || 'Unknown error');
    } finally {
      setNegLoading(false);
    }
  };

  // Handle Salary Breakdown Calculation
  const handleCalculateBreakdown = async (req: SalaryBreakdownRequest) => {
    try {
      setBreakdownLoading(true);
      const res = await salaryApi.calculateBreakdown(req);
      setBreakdownResult(res);
      showToast('Salary breakdown generated!');
    } catch (err: any) {
      showErrorAlert('Breakdown Error', err.message || 'Unknown error');
    } finally {
      setBreakdownLoading(false);
    }
  };

  // Copy to clipboard helper
  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showToast('Copied to clipboard!');
    setTimeout(() => setCopiedKey(null), 2500);
  };

  // Filtered market benchmarks
  const filteredBenchmarks = useMemo(() => {
    return marketBenchmarks.filter(b => {
      const matchRole = !marketSearchRole || b.roleTitle.toLowerCase().includes(marketSearchRole.toLowerCase()) || b.techSkills.toLowerCase().includes(marketSearchRole.toLowerCase());
      const matchLoc = marketLocationFilter === 'All' || b.location.toLowerCase().includes(marketLocationFilter.toLowerCase());
      const matchInd = marketIndustryFilter === 'All' || b.industry.toLowerCase().includes(marketIndustryFilter.toLowerCase());
      return matchRole && matchLoc && matchInd;
    });
  }, [marketBenchmarks, marketSearchRole, marketLocationFilter, marketIndustryFilter]);

  // Filtered companies
  const filteredCompanies = useMemo(() => {
    return companies.filter(c => {
      return !companySearch || c.companyName.toLowerCase().includes(companySearch.toLowerCase()) || c.roleTitle.toLowerCase().includes(companySearch.toLowerCase());
    });
  }, [companies, companySearch]);

  // PDF Export / Print
  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div className="space-y-6 pb-12 font-sans">
      {/* Options & Navigation Bar (No Hero Section) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3 sm:p-4 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 print:hidden">
        {/* Tab Navigation Options */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-blue-600 text-white shadow-xs font-bold'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900 border border-slate-200/60'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Dashboard KPI Overview
          </button>
          <button
            onClick={() => {
              setActiveTab('calculator');
              if (!calcResult) handleCalculateExpected();
            }}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'calculator'
                ? 'bg-blue-600 text-white shadow-xs font-bold'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900 border border-slate-200/60'
            }`}
          >
            <Calculator className="w-4 h-4" />
            Expected Salary AI Calculator
          </button>
          <button
            onClick={() => setActiveTab('market')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'market'
                ? 'bg-blue-600 text-white shadow-xs font-bold'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900 border border-slate-200/60'
            }`}
          >
            <Layers className="w-4 h-4" />
            Market Role Benchmarks
          </button>
          <button
            onClick={() => setActiveTab('companies')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'companies'
                ? 'bg-blue-600 text-white shadow-xs font-bold'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900 border border-slate-200/60'
            }`}
          >
            <Building2 className="w-4 h-4" />
            Company Pay Comparisons
          </button>
          <button
            onClick={() => {
              setActiveTab('negotiation');
              if (!negResult) handleGenerateNegotiation();
            }}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'negotiation'
                ? 'bg-blue-600 text-white shadow-xs font-bold'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900 border border-slate-200/60'
            }`}
          >
            <Sparkles className="w-4 h-4 text-cyan-600" />
            AI Salary Negotiation Assistant
          </button>
          <button
            onClick={() => setActiveTab('breakdown')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'breakdown'
                ? 'bg-blue-600 text-white shadow-xs font-bold'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900 border border-slate-200/60'
            }`}
          >
            <PieChart className="w-4 h-4" />
            CTC In-Hand Breakdown
          </button>
        </div>

        {/* Currency Switcher & Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold">
            <button
              onClick={() => setCurrency('INR')}
              className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                currency === 'INR' ? 'bg-white text-blue-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              INR (₹)
            </button>
            <button
              onClick={() => setCurrency('USD')}
              className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                currency === 'USD' ? 'bg-white text-blue-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              USD ($)
            </button>
            <button
              onClick={() => setCurrency('EUR')}
              className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                currency === 'EUR' ? 'bg-white text-blue-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              EUR (€)
            </button>
          </div>

          <button
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs transition-all border border-slate-200 cursor-pointer"
            title="Export PDF"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            Export PDF
          </button>

          <button
            onClick={loadInitialData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold text-xs border border-blue-200 transition-all cursor-pointer disabled:opacity-50"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <p className="text-sm font-medium">{error}</p>
          </div>
          <button
            onClick={loadInitialData}
            className="text-xs font-semibold text-red-800 underline hover:text-red-900"
          >
            Retry Loading
          </button>
        </div>
      )}

      {/* TAB 1: OVERVIEW & KPI CARDS */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* 6 Key Performance Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            {/* Expected Salary */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:border-blue-300 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Expected Salary
                </span>
                <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
                  <Coins className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <h3 className="text-xl font-extrabold text-slate-900">
                  {summary ? fmt(summary.expectedSalary) : '₹18.0 LPA'}
                </h3>
                <p className="text-[11px] text-blue-600 font-medium mt-1 flex items-center gap-1">
                  Target compensation
                </p>
              </div>
            </div>

            {/* Current Salary (Optional) */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:border-indigo-300 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Current CTC
                </span>
                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                  <Briefcase className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <h3 className="text-xl font-extrabold text-slate-900">
                  {summary?.currentSalary ? fmt(summary.currentSalary) : '₹12.0 LPA'}
                </h3>
                <p className="text-[11px] text-slate-500 mt-1">
                  Existing baseline
                </p>
              </div>
            </div>

            {/* Market Average */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:border-cyan-300 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Market Average
                </span>
                <div className="p-2 rounded-xl bg-cyan-50 text-cyan-600 border border-cyan-100">
                  <BarChart3 className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <h3 className="text-xl font-extrabold text-slate-900">
                  {summary ? fmt(summary.marketAverageSalary) : '₹16.5 LPA'}
                </h3>
                <p className="text-[11px] text-slate-500 mt-1">
                  50th percentile median
                </p>
              </div>
            </div>

            {/* Highest Market Salary */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:border-emerald-300 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Highest Market
                </span>
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
                  <ArrowUpRight className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <h3 className="text-xl font-extrabold text-emerald-700">
                  {summary ? fmt(summary.highestMarketSalary) : '₹68.0 LPA'}
                </h3>
                <p className="text-[11px] text-emerald-600 font-medium mt-1">
                  Tier-1 Product top band
                </p>
              </div>
            </div>

            {/* Lowest Market Salary */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:border-amber-300 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Lowest Market
                </span>
                <div className="p-2 rounded-xl bg-amber-50 text-amber-600 border border-amber-100">
                  <Shield className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <h3 className="text-xl font-extrabold text-slate-700">
                  {summary ? fmt(summary.lowestMarketSalary) : '₹4.5 LPA'}
                </h3>
                <p className="text-[11px] text-slate-400 mt-1">
                  Fresher floor baseline
                </p>
              </div>
            </div>

            {/* Growth Potential */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-md">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-blue-100 uppercase tracking-wider">
                  Hike Potential
                </span>
                <div className="p-2 rounded-xl bg-white/20 text-white">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <h3 className="text-2xl font-black">
                  +{summary?.salaryGrowthPotentialPercent ?? 38.5}%
                </h3>
                <p className="text-[11px] text-blue-100 font-medium mt-1">
                  Achievable next step
                </p>
              </div>
            </div>
          </div>

          {/* Quick Actions & AI Intelligence Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Top Paying Roles Card */}
            <div className="lg:col-span-2 rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-blue-600" />
                    Highest Paying Technical Domains in 2026
                  </h3>
                  <p className="text-xs text-slate-500">
                    Average and top-band compensation benchmarks from verified offers
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('market')}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                >
                  View All Roles <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="mt-4 space-y-3.5">
                {summary?.topRoles && summary.topRoles.length > 0 ? (
                  summary.topRoles.map((role, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-slate-50 hover:bg-blue-50/50 transition-all border border-slate-100 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-6 h-6 rounded-lg bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div>
                          <p className="font-bold text-sm text-slate-900">{role.roleTitle}</p>
                          <p className="text-[11px] text-slate-500">{role.experienceRange} Experience</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-extrabold text-blue-700">{fmt(role.averageSalary)}</p>
                        <p className="text-[10px] text-slate-400">Up to {fmt(role.maxSalary)}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 py-4 text-center">Loading market benchmarks...</p>
                )}
              </div>
            </div>

            {/* Quick Negotiation Assistant Banner */}
            <div className="rounded-2xl bg-gradient-to-br from-indigo-900 via-blue-900 to-slate-900 text-white p-6 shadow-md flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-cyan-300 text-xs font-semibold mb-3 border border-white/10">
                  <Sparkles className="w-3.5 h-3.5" /> AI COPILOT
                </div>
                <h3 className="text-xl font-extrabold leading-snug">
                  Got a Job Offer? Let AI Craft Your Counter-Offer.
                </h3>
                <p className="text-xs text-blue-200/90 mt-2 leading-relaxed">
                  Generate email, LinkedIn InMail, WhatsApp, and HR discussion scripts tailored to your target package and tone in 5 seconds.
                </p>

                <div className="mt-5 space-y-2 text-xs text-blue-100">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span>Personalized leverage points & justifications</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span>Pre-empts HR salary band objections</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span>Calculates walkaway floor & target stretch</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setActiveTab('negotiation')}
                className="mt-6 w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 font-bold text-xs shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                Launch Negotiation Assistant <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Experience Progression Ladder */}
          <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-1">
              <TrendingUp className="w-4 h-4 text-indigo-600" />
              Seniority Experience & Salary Growth Ladder
            </h3>
            <p className="text-xs text-slate-500 mb-5">
              Typical tech compensation trajectories across career phases in India tech hubs
            </p>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {summary?.experienceGrowthLadders.map((ladder, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-slate-200/70 bg-gradient-to-b from-slate-50 to-white hover:border-blue-400 transition-all flex flex-col justify-between"
                >
                  <div>
                    <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider block">
                      Stage {idx + 1}
                    </span>
                    <h4 className="text-xs font-bold text-slate-900 mt-1 line-clamp-1">{ladder.level}</h4>
                    <p className="text-[11px] text-slate-500 font-medium">{ladder.experienceRange}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <span className="text-[10px] text-slate-400 block">Median CTC</span>
                    <p className="text-base font-extrabold text-slate-900">{fmt(ladder.medianSalary)}</p>
                    <span className="text-[10px] text-emerald-600 font-semibold block mt-1">
                      Top Band: {fmt(ladder.topTierSalary)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: EXPECTED SALARY CALCULATOR */}
      {activeTab === 'calculator' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Input Form Column */}
          <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Calculator className="w-5 h-5 text-blue-600" />
                Expected Salary AI Calculator
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Input your credentials to calculate your personalized market valuation.
              </p>
            </div>

            <form onSubmit={handleCalculateExpected} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Current Job Role</label>
                <input
                  type="text"
                  value={calcForm.currentRole}
                  onChange={(e) => setCalcForm({ ...calcForm, currentRole: e.target.value })}
                  placeholder="e.g. Software Engineer / Backend Developer"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-600"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Target Job Role</label>
                <input
                  type="text"
                  value={calcForm.targetRole}
                  onChange={(e) => setCalcForm({ ...calcForm, targetRole: e.target.value })}
                  placeholder="e.g. Senior Full Stack Engineer"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Total Experience (Years)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={calcForm.totalExperienceYears}
                    onChange={(e) => setCalcForm({ ...calcForm, totalExperienceYears: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Current CTC (₹)</label>
                  <input
                    type="number"
                    value={calcForm.currentCtc || ''}
                    onChange={(e) => setCalcForm({ ...calcForm, currentCtc: parseFloat(e.target.value) || undefined })}
                    placeholder="e.g. 1200000"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Preferred Location</label>
                  <select
                    value={calcForm.preferredLocation}
                    onChange={(e) => setCalcForm({ ...calcForm, preferredLocation: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-600"
                  >
                    <option value="Bengaluru">Bengaluru / Bangalore</option>
                    <option value="Hyderabad">Hyderabad</option>
                    <option value="Pune">Pune</option>
                    <option value="Mumbai">Mumbai</option>
                    <option value="Delhi-NCR">Delhi-NCR (Gurugram/Noida)</option>
                    <option value="Chennai">Chennai</option>
                    <option value="Kolkata">Kolkata</option>
                    <option value="Remote">Remote</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Target Industry</label>
                  <select
                    value={calcForm.industry}
                    onChange={(e) => setCalcForm({ ...calcForm, industry: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-600"
                  >
                    <option value="Product & SaaS">Product & SaaS</option>
                    <option value="FinTech">FinTech & Banking</option>
                    <option value="AI & DeepTech">AI & DeepTech</option>
                    <option value="E-Commerce">E-Commerce</option>
                    <option value="IT Services & Consulting">IT Services & Consulting</option>
                    <option value="HealthTech">HealthTech</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Technical Skills & Tools</label>
                <textarea
                  rows={2}
                  value={calcForm.technicalSkills}
                  onChange={(e) => setCalcForm({ ...calcForm, technicalSkills: e.target.value })}
                  placeholder="e.g. React, TypeScript, .NET Core, Microservices, AWS"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-600"
                />
              </div>

              <button
                type="submit"
                disabled={calcLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4 text-cyan-300" />
                {calcLoading ? 'Calculating Market Value...' : 'Analyze Market Value'}
              </button>
            </form>
          </div>

          {/* Results Column */}
          <div className="lg:col-span-7 space-y-4">
            {calcResult ? (
              <div className="space-y-4">
                {/* Hero Results Banner */}
                <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-indigo-950 text-white p-6 shadow-md border border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-cyan-300 uppercase tracking-wider">
                      Recommended Market Compensation
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/30">
                      +{calcResult.estimatedSalaryHikePercentage}% Target Hike
                    </span>
                  </div>

                  <div className="mt-3 flex items-baseline gap-2">
                    <h3 className="text-3xl sm:text-4xl font-black text-white">
                      {fmt(calcResult.recommendedExpectedSalary)}
                    </h3>
                    <span className="text-xs text-slate-400">per annum</span>
                  </div>

                  {/* Range Slider / Bar */}
                  <div className="mt-6 pt-4 border-t border-slate-800">
                    <div className="flex justify-between text-xs text-slate-400 mb-1.5 font-medium">
                      <span>Walkaway Floor: <strong className="text-slate-200">{fmt(calcResult.minimumAcceptableSalary)}</strong></span>
                      <span>Market Average: <strong className="text-slate-200">{fmt(calcResult.averageMarketSalary)}</strong></span>
                      <span>Top 10%: <strong className="text-cyan-300">{fmt(calcResult.maximumPotentialSalary)}</strong></span>
                    </div>
                    <div className="h-3 w-full bg-slate-800 rounded-full overflow-hidden flex">
                      <div className="w-[30%] bg-amber-500/70" title="Conservative Range" />
                      <div className="w-[45%] bg-blue-500" title="Target Range" />
                      <div className="w-[25%] bg-cyan-400" title="Stretch Potential" />
                    </div>
                  </div>
                </div>

                {/* Calculation Factors Breakdown */}
                <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
                  <h4 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-blue-600" />
                    Valuation Modifiers & Factors
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {calcResult.factors.map((factor, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-start justify-between">
                        <div>
                          <p className="font-bold text-slate-800">{factor.factorName}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">{factor.impactDescription}</p>
                        </div>
                        <span className="font-extrabold text-blue-700 bg-blue-50 px-2 py-1 rounded-md">
                          {factor.valueFormatted}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 p-3.5 rounded-xl bg-blue-50/70 border border-blue-100 text-xs text-blue-900 leading-relaxed">
                    <p className="font-bold mb-1 flex items-center gap-1.5 text-blue-950">
                      <Info className="w-4 h-4 text-blue-600 shrink-0" />
                      AI Valuation Explanation:
                    </p>
                    {calcResult.explanation}
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full min-h-[350px] rounded-2xl bg-white border border-slate-200/80 p-8 flex flex-col items-center justify-center text-center text-slate-400 shadow-xs">
                <Calculator className="w-12 h-12 text-slate-300 mb-3" />
                <h3 className="font-bold text-slate-700 text-base">Run Your Salary Estimate</h3>
                <p className="text-xs text-slate-400 mt-1 max-w-sm">
                  Fill in your experience, role, and location on the left and click "Analyze Market Value" to generate real-time compensation projections.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: MARKET ROLE BENCHMARKS */}
      {activeTab === 'market' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 text-xs">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={marketSearchRole}
                onChange={(e) => setMarketSearchRole(e.target.value)}
                placeholder="Search by Job Role or Tech Skills (e.g. React, .NET, Python, DevOps)..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={marketLocationFilter}
                onChange={(e) => setMarketLocationFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 cursor-pointer"
              >
                <option value="All">All Locations</option>
                <option value="Bengaluru">Bengaluru</option>
                <option value="Hyderabad">Hyderabad</option>
                <option value="Pune">Pune</option>
                <option value="Delhi-NCR">Delhi-NCR</option>
                <option value="Remote">Remote</option>
              </select>

              <select
                value={marketIndustryFilter}
                onChange={(e) => setMarketIndustryFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 cursor-pointer"
              >
                <option value="All">All Industries</option>
                <option value="Product & SaaS">Product & SaaS</option>
                <option value="FinTech">FinTech</option>
                <option value="AI & DeepTech">AI & DeepTech</option>
                <option value="IT Services & Consulting">IT Services</option>
              </select>
            </div>
          </div>

          {/* Benchmark Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredBenchmarks.map((item) => (
              <div
                key={item.id}
                className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:border-blue-300 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 leading-snug">{item.roleTitle}</h4>
                      <p className="text-xs text-blue-600 font-semibold mt-0.5">{item.experienceRange}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-mono shrink-0">
                      {item.location}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-500 mt-2 line-clamp-1">
                    <strong className="text-slate-700">Skills:</strong> {item.techSkills}
                  </p>

                  {/* Percentile Distribution Visualizer */}
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <div className="flex justify-between items-baseline mb-1">
                      <span className="text-[11px] text-slate-400 font-medium">Average Pay:</span>
                      <span className="text-base font-black text-slate-900">{fmt(item.averageSalary)}</span>
                    </div>

                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden flex my-2">
                      <div className="w-[20%] bg-slate-300" title={`Min: ${fmt(item.minSalary)}`} />
                      <div className="w-[30%] bg-blue-400" title={`25th%: ${fmt(item.percentile25)}`} />
                      <div className="w-[30%] bg-blue-600" title={`75th%: ${fmt(item.percentile75)}`} />
                      <div className="w-[20%] bg-emerald-500" title={`Max: ${fmt(item.maxSalary)}`} />
                    </div>

                    <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                      <span>Min: {fmt(item.minSalary)}</span>
                      <span>Median: {fmt(item.medianSalary)}</span>
                      <span>Max: {fmt(item.maxSalary)}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                  <span>{item.sampleSize} verified submissions</span>
                  <span className="truncate max-w-[130px]">{item.dataSource}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: COMPANY PAY SCALE COMPARISONS */}
      {activeTab === 'companies' && (
        <div className="space-y-5">
          {/* Search and Company Selector */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-3 text-xs">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-blue-600" />
                  Company-Wise Compensation Matrix
                </h3>
                <p className="text-xs text-slate-500">
                  Compare verified compensation across Tier-1 Big Tech, Unicorns, and MNC IT Services.
                </p>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={companySearch}
                  onChange={(e) => setCompanySearch(e.target.value)}
                  placeholder="Filter by company or role..."
                  className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
                />
              </div>
            </div>
          </div>

          {/* Company Comparison Table */}
          <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                    <th className="py-3 px-4">Company</th>
                    <th className="py-3 px-4">Job Role</th>
                    <th className="py-3 px-4">Experience</th>
                    <th className="py-3 px-4">Salary Range</th>
                    <th className="py-3 px-4">Average CTC</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4">Sample Size</th>
                    <th className="py-3 px-4">Source & Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                  {filteredCompanies.map((c) => (
                    <tr key={c.id} className="hover:bg-blue-50/40 transition-colors">
                      {/* Company Name */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs shrink-0">
                            {c.companyName.charAt(0)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">{c.companyName}</p>
                            <span className="text-[10px] text-slate-400">{c.companyTier}</span>
                          </div>
                        </div>
                      </td>

                      {/* Job Role */}
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {c.roleTitle}
                      </td>

                      {/* Experience */}
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                        {c.experienceRange}
                      </td>

                      {/* Salary Range */}
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-800">
                          {fmt(c.minSalary)} – {fmt(c.maxSalary)}
                        </span>
                      </td>

                      {/* Average CTC */}
                      <td className="py-3 px-4">
                        <span className="font-black text-sm text-blue-700">
                          {fmt(c.averageSalary)}
                        </span>
                      </td>

                      {/* Location */}
                      <td className="py-3 px-4 text-slate-500">
                        {c.location}
                      </td>

                      {/* Sample Size */}
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                        {c.sampleSize} verified
                      </td>

                      {/* Source */}
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Verified
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: AI SALARY NEGOTIATION ASSISTANT */}
      {activeTab === 'negotiation' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Inputs Column */}
          <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-50 text-cyan-700 text-[11px] font-bold mb-2">
                <Sparkles className="w-3.5 h-3.5 text-cyan-600" /> AI NEGOTIATOR COPILOT
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                Offer Details & Target Package
              </h2>
              <p className="text-xs text-slate-500">
                Enter your existing offer and expectations to let AI craft an optimal counter-offer.
              </p>
            </div>

            <form onSubmit={handleGenerateNegotiation} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Company Name</label>
                  <input
                    type="text"
                    value={negForm.companyName}
                    onChange={(e) => setNegForm({ ...negForm, companyName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Job Role</label>
                  <input
                    type="text"
                    value={negForm.jobRole}
                    onChange={(e) => setNegForm({ ...negForm, jobRole: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Offered CTC (₹)</label>
                  <input
                    type="number"
                    value={negForm.offeredCtc}
                    onChange={(e) => setNegForm({ ...negForm, offeredCtc: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden font-bold text-blue-700"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Expected CTC (₹)</label>
                  <input
                    type="number"
                    value={negForm.expectedCtc}
                    onChange={(e) => setNegForm({ ...negForm, expectedCtc: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden font-bold text-emerald-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Current CTC (₹)</label>
                  <input
                    type="number"
                    value={negForm.currentCtc || ''}
                    onChange={(e) => setNegForm({ ...negForm, currentCtc: parseFloat(e.target.value) || undefined })}
                    placeholder="Optional"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Experience (Years)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={negForm.yearsOfExperience}
                    onChange={(e) => setNegForm({ ...negForm, yearsOfExperience: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Competing Offers / Leverage Points</label>
                <input
                  type="text"
                  value={negForm.competingOffers || ''}
                  onChange={(e) => setNegForm({ ...negForm, competingOffers: e.target.value })}
                  placeholder="e.g. Fintech company ₹18 LPA offer or immediate joining"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Negotiation Tone</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['Confident', 'Professional', 'Polite', 'Assertive'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setNegForm({ ...negForm, preferredTone: t })}
                      className={`py-1.5 px-2 rounded-lg font-medium text-[11px] transition-all cursor-pointer ${
                        negForm.preferredTone === t
                          ? 'bg-blue-600 text-white font-bold'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={negLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4 text-cyan-300" />
                {negLoading ? 'Generating AI Playbook...' : 'Generate Negotiation Playbook'}
              </button>
            </form>
          </div>

          {/* Results Column */}
          <div className="lg:col-span-7 space-y-4">
            {negResult ? (
              <div className="space-y-4">
                {/* Counter Offer KPI Banner */}
                <div className="rounded-2xl bg-gradient-to-br from-indigo-900 via-blue-900 to-slate-900 text-white p-6 shadow-md border border-indigo-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-cyan-300 uppercase tracking-wider">
                      Recommended Counter-Offer
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-cyan-400/20 text-cyan-300 text-xs font-bold border border-cyan-400/30">
                      +{negResult.suggestedSalaryHikePercentage}% Recommended Hike
                    </span>
                  </div>

                  <div className="mt-3 flex items-baseline gap-3">
                    <h3 className="text-3xl sm:text-4xl font-black text-white">
                      {fmt(negResult.recommendedCounterOffer)}
                    </h3>
                    <span className="text-xs text-blue-200">
                      Initial Offer: <strong className="text-white line-through">{fmt(negResult.offeredCtc)}</strong>
                    </span>
                  </div>

                  {/* Range Targets */}
                  <div className="mt-5 grid grid-cols-3 gap-3 pt-4 border-t border-white/10 text-xs">
                    <div>
                      <span className="text-[10px] text-blue-200 block">Walkaway Floor</span>
                      <strong className="text-white text-sm">{fmt(negResult.minimumAcceptablePackage)}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-cyan-300 block">Recommended Target</span>
                      <strong className="text-cyan-300 text-sm">{fmt(negResult.recommendedCounterOffer)}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-blue-200 block">Stretch Goal</span>
                      <strong className="text-white text-sm">{fmt(negResult.negotiationRangeMax)}</strong>
                    </div>
                  </div>
                </div>

                {/* AI Negotiation Messages with Channel Selector */}
                <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
                    <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-blue-600" />
                      Ready-to-Send Negotiation Drafts ({negResult.selectedTone} Tone)
                    </h4>

                    {/* Channels */}
                    <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
                      <button
                        onClick={() => setActiveMessageChannel('email')}
                        className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                          activeMessageChannel === 'email' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        <Mail className="w-3.5 h-3.5" /> Email
                      </button>
                      <button
                        onClick={() => setActiveMessageChannel('linkedIn')}
                        className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                          activeMessageChannel === 'linkedIn' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        <Send className="w-3.5 h-3.5" /> LinkedIn
                      </button>
                      <button
                        onClick={() => setActiveMessageChannel('whatsApp')}
                        className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                          activeMessageChannel === 'whatsApp' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        <Smartphone className="w-3.5 h-3.5" /> WhatsApp
                      </button>
                      <button
                        onClick={() => setActiveMessageChannel('script')}
                        className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                          activeMessageChannel === 'script' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        <PhoneCall className="w-3.5 h-3.5" /> HR Script
                      </button>
                    </div>
                  </div>

                  {/* Message Content */}
                  <div className="mt-3 relative">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 font-mono whitespace-pre-wrap leading-relaxed max-h-64 overflow-y-auto">
                      {activeMessageChannel === 'email' && negResult.messages.email}
                      {activeMessageChannel === 'linkedIn' && negResult.messages.linkedIn}
                      {activeMessageChannel === 'whatsApp' && negResult.messages.whatsApp}
                      {activeMessageChannel === 'script' && negResult.messages.hrDiscussionScript}
                    </div>

                    <button
                      onClick={() => {
                        const txt =
                          activeMessageChannel === 'email'
                            ? negResult.messages.email
                            : activeMessageChannel === 'linkedIn'
                            ? negResult.messages.linkedIn
                            : activeMessageChannel === 'whatsApp'
                            ? negResult.messages.whatsApp
                            : negResult.messages.hrDiscussionScript;
                        handleCopy(txt, activeMessageChannel);
                      }}
                      className="absolute top-2.5 right-2.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      {copiedKey === activeMessageChannel ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-slate-500" /> Copy Draft
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Anticipated HR Objections & Counter-Rebuttals */}
                <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
                  <h4 className="font-bold text-sm text-slate-900 mb-3 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-emerald-600" />
                    Anticipated Employer Objections & Counter-Rebuttals
                  </h4>
                  <div className="space-y-3 text-xs">
                    {negResult.employerObjections.map((item, idx) => (
                      <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                        <p className="font-bold text-red-700 flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          Objection: "{item.objection}"
                        </p>
                        <p className="text-slate-700 leading-relaxed pl-5 font-medium">
                          <strong className="text-emerald-700">How to Respond: </strong>
                          {item.recommendedResponse}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full min-h-[350px] rounded-2xl bg-white border border-slate-200/80 p-8 flex flex-col items-center justify-center text-center text-slate-400 shadow-xs">
                <Sparkles className="w-12 h-12 text-slate-300 mb-3" />
                <h3 className="font-bold text-slate-700 text-base">Generate Your Negotiation Playbook</h3>
                <p className="text-xs text-slate-400 mt-1 max-w-sm">
                  Provide your current offer details on the left and let NEXORA AI synthesize customized scripts and counter-arguments.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: SALARY BREAKDOWN CALCULATOR */}
      {activeTab === 'breakdown' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Controls Column */}
          <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <PieChart className="w-5 h-5 text-indigo-600" />
                CTC In-Hand Salary Calculator
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Calculate your estimated monthly take-home pay based on Indian Income Tax FY 2024-25/25-26 rules.
              </p>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Annual CTC (₹)</label>
                <input
                  type="number"
                  step="50000"
                  value={breakdownForm.annualCtc}
                  onChange={(e) => {
                    const newCtc = parseFloat(e.target.value) || 0;
                    const updated = { ...breakdownForm, annualCtc: newCtc };
                    setBreakdownForm(updated);
                    handleCalculateBreakdown(updated);
                  }}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden font-extrabold text-sm text-indigo-700"
                />
              </div>

              {/* Quick Preset Buttons */}
              <div className="flex flex-wrap gap-1.5">
                {[600000, 1000000, 1500000, 2000000, 3000000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      const updated = { ...breakdownForm, annualCtc: amt };
                      setBreakdownForm(updated);
                      handleCalculateBreakdown(updated);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                      breakdownForm.annualCtc === amt
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {fmt(amt)}
                  </button>
                ))}
              </div>

              {/* Tax Regime Selector */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1.5">Income Tax Regime</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const updated = { ...breakdownForm, taxRegime: 'New' };
                      setBreakdownForm(updated);
                      handleCalculateBreakdown(updated);
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      breakdownForm.taxRegime === 'New'
                        ? 'border-indigo-600 bg-indigo-50/60 text-indigo-900 font-bold'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    <span className="block font-bold">New Tax Regime</span>
                    <span className="text-[10px] text-slate-500 font-normal">₹75K std deduction, lower slabs</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const updated = { ...breakdownForm, taxRegime: 'Old' };
                      setBreakdownForm(updated);
                      handleCalculateBreakdown(updated);
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      breakdownForm.taxRegime === 'Old'
                        ? 'border-indigo-600 bg-indigo-50/60 text-indigo-900 font-bold'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    <span className="block font-bold">Old Tax Regime</span>
                    <span className="text-[10px] text-slate-500 font-normal">Allows 80C, HRA, 80D claims</span>
                  </button>
                </div>
              </div>

              {/* Additional Options */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={breakdownForm.isMetroCity}
                    onChange={(e) => {
                      const updated = { ...breakdownForm, isMetroCity: e.target.checked };
                      setBreakdownForm(updated);
                      handleCalculateBreakdown(updated);
                    }}
                    className="rounded-sm text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-slate-700 font-medium">Metro City (HRA @ 50% vs 40%)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={breakdownForm.capProvidentFund}
                    onChange={(e) => {
                      const updated = { ...breakdownForm, capProvidentFund: e.target.checked };
                      setBreakdownForm(updated);
                      handleCalculateBreakdown(updated);
                    }}
                    className="rounded-sm text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-slate-700 font-medium">Cap PF at statutory ₹1,800/month</span>
                </label>
              </div>
            </div>
          </div>

          {/* Breakdown Results Column */}
          <div className="lg:col-span-7 space-y-4">
            {breakdownResult && (
              <div className="space-y-4">
                {/* Highlight Card: Monthly In-Hand */}
                <div className="rounded-2xl bg-gradient-to-br from-indigo-700 to-blue-700 text-white p-6 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-semibold text-blue-200 uppercase tracking-wider block">
                      Estimated Monthly Take-Home Salary
                    </span>
                    <h3 className="text-3xl sm:text-4xl font-black mt-1">
                      {fmtFull(breakdownResult.estimatedMonthlyInHand)}
                    </h3>
                    <p className="text-xs text-blue-100 font-medium mt-1">
                      {fmtFull(breakdownResult.annualInHand)} / year net in-hand
                    </p>
                  </div>

                  <div className="bg-white/15 backdrop-blur-md px-4 py-3 rounded-xl border border-white/20 text-right">
                    <span className="text-[10px] text-blue-200 block uppercase">Effective Tax Rate</span>
                    <span className="text-xl font-bold text-white">{breakdownResult.effectiveTaxRatePercent}%</span>
                  </div>
                </div>

                {/* Salary Components Itemized Table */}
                <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
                  <h4 className="font-bold text-sm text-slate-900 mb-3">Itemized Pay Slip Structure</h4>
                  <div className="divide-y divide-slate-100 text-xs">
                    {/* Basic */}
                    <div className="py-2.5 flex justify-between items-center">
                      <span className="text-slate-600">Basic Salary (40% of CTC)</span>
                      <div className="text-right font-mono">
                        <strong className="text-slate-900">{fmtFull(breakdownResult.basicSalaryMonthly)}/mo</strong>
                        <span className="text-slate-400 text-[10px] block">{fmtFull(breakdownResult.basicSalaryAnnual)}/yr</span>
                      </div>
                    </div>

                    {/* HRA */}
                    <div className="py-2.5 flex justify-between items-center">
                      <span className="text-slate-600">House Rent Allowance (HRA)</span>
                      <div className="text-right font-mono">
                        <strong className="text-slate-900">{fmtFull(breakdownResult.hraMonthly)}/mo</strong>
                        <span className="text-slate-400 text-[10px] block">{fmtFull(breakdownResult.hraAnnual)}/yr</span>
                      </div>
                    </div>

                    {/* Special Allowance */}
                    <div className="py-2.5 flex justify-between items-center">
                      <span className="text-slate-600">Special / Flexi Allowances</span>
                      <div className="text-right font-mono">
                        <strong className="text-slate-900">{fmtFull(breakdownResult.specialAllowanceMonthly)}/mo</strong>
                        <span className="text-slate-400 text-[10px] block">{fmtFull(breakdownResult.specialAllowanceAnnual)}/yr</span>
                      </div>
                    </div>

                    {/* Monthly Gross */}
                    <div className="py-2.5 flex justify-between items-center bg-slate-50 px-2 rounded-lg font-bold">
                      <span className="text-slate-900">Monthly Gross Earnings</span>
                      <span className="text-blue-700 font-mono text-sm">{fmtFull(breakdownResult.monthlyGrossSalary)}/mo</span>
                    </div>

                    {/* Deductions Header */}
                    <div className="pt-3 pb-1 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Statutory Monthly Deductions
                    </div>

                    {/* Employee PF */}
                    <div className="py-2 flex justify-between items-center">
                      <span className="text-slate-600">Employee Provident Fund (PF)</span>
                      <span className="text-red-600 font-mono font-semibold">-{fmtFull(breakdownResult.employeePfMonthly)}/mo</span>
                    </div>

                    {/* Professional Tax */}
                    <div className="py-2 flex justify-between items-center">
                      <span className="text-slate-600">Professional Tax (PT)</span>
                      <span className="text-red-600 font-mono font-semibold">-{fmtFull(breakdownResult.professionalTaxMonthly)}/mo</span>
                    </div>

                    {/* Income Tax */}
                    <div className="py-2 flex justify-between items-center">
                      <span className="text-slate-600">Estimated Income Tax (TDS)</span>
                      <span className="text-red-600 font-mono font-semibold">-{fmtFull(breakdownResult.incomeTaxMonthly)}/mo</span>
                    </div>
                  </div>
                </div>

                {/* Tax Regime Comparison Note */}
                <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-100 text-xs text-indigo-900 leading-relaxed">
                  <p className="font-bold mb-1 text-indigo-950">
                    💡 Tax Regime Advisory: {breakdownResult.taxRegimeComparison.recommendedRegime} Regime Recommended
                  </p>
                  <p>{breakdownResult.taxRegimeComparison.adviceNote}</p>
                  <p className="text-[10px] text-slate-400 mt-2 font-mono">{breakdownResult.disclaimer}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
