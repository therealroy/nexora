import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MessagesSquare,
  Search,
  Building2,
  Award,
  Sparkles,
  Lock,
  CheckCircle2,
  Calendar,
  Clock,
  Send,
  Plus,
  HelpCircle,
  Code2,
  BookOpen,
  ArrowRight,
  Eye,
  Check,
  X,
  FileQuestion,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { interviewsApi } from '../api/interviewsApi';
import type {
  InterviewCompany,
  InterviewExperience,
  InterviewQuestionSet,
  InterviewQuestionItem
} from '../types/interviews';
import { useAuth } from '../auth/AuthContext';

export const InterviewExperiencePage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'experiences' | 'questions'>('experiences');
  const [companies, setCompanies] = useState<InterviewCompany[]>([]);
  const [experiences, setExperiences] = useState<InterviewExperience[]>([]);
  const [questionSets, setQuestionSets] = useState<InterviewQuestionSet[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const [loading, setLoading] = useState<boolean>(true);

  // Experience Details Modal
  const [selectedExperience, setSelectedExperience] = useState<InterviewExperience | null>(null);
  const [selectedQuestionSet, setSelectedQuestionSet] = useState<InterviewQuestionSet | null>(null);
  const [expandedQuestionId, setExpandedQuestionId] = useState<string | null>(null);

  // Submit Experience Modal
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState<boolean>(false);
  const [submitCompanyId, setSubmitCompanyId] = useState<string>('');
  const [submitRole, setSubmitRole] = useState<string>('Software Development Engineer');
  const [submitLevel, setSubmitLevel] = useState<string>('Fresher (0-1 yrs)');
  const [submitDiff, setSubmitDiff] = useState<string>('Medium');
  const [submitVerdict, setSubmitVerdict] = useState<string>('Offered');
  const [submitCtc, setSubmitCtc] = useState<string>('₹14 LPA');
  const [submitOverview, setSubmitOverview] = useState<string>('');
  const [submitTips, setSubmitTips] = useState<string>('');
  const [submitRoundName, setSubmitRoundName] = useState<string>('Round 1: Technical & DSA');
  const [submitRoundQuestions, setSubmitRoundQuestions] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [alertBanner, setAlertBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadData();
  }, [selectedCompanyId, selectedDifficulty, searchQuery, activeTab]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [comps, exps, qSets] = await Promise.all([
        interviewsApi.getCompanies(),
        interviewsApi.getExperiences({
          companyId: selectedCompanyId === 'all' ? undefined : selectedCompanyId,
          difficulty: selectedDifficulty === 'all' ? undefined : selectedDifficulty,
          search: searchQuery || undefined,
        }),
        interviewsApi.getQuestionSets({
          companyId: selectedCompanyId === 'all' ? undefined : selectedCompanyId,
          search: searchQuery || undefined,
        }),
      ]);
      setCompanies(comps);
      setExperiences(exps);
      setQuestionSets(qSets);

      if (comps.length > 0 && !submitCompanyId) {
        setSubmitCompanyId(comps[0].id);
      }
    } catch (err) {
      console.error('Failed to load interview experience data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUnlockExperience = async (exp: InterviewExperience) => {
    if (!user) {
      navigate('/login');
      return;
    }

    try {
      const order = await interviewsApi.createOrder({ experienceId: exp.id });
      if (order.isFreeAccessGranted) {
        setAlertBanner({ type: 'success', text: 'Free access granted! Full interview details unlocked.' });
        await loadData();
        const updated = await interviewsApi.getExperience(exp.id);
        setSelectedExperience(updated);
        return;
      }

      const verify = await interviewsApi.verifyPayment({ experienceId: exp.id, orderId: order.orderId });
      if (verify.success) {
        setAlertBanner({ type: 'success', text: `Unlocked lifetime access to "${exp.title}"!` });
        await loadData();
        const updated = await interviewsApi.getExperience(exp.id);
        setSelectedExperience(updated);
      }
    } catch (err: any) {
      setAlertBanner({ type: 'error', text: err.message || 'Payment unlock failed.' });
    }
  };

  const handleUnlockQuestionSet = async (qs: InterviewQuestionSet) => {
    if (!user) {
      navigate('/login');
      return;
    }

    try {
      const order = await interviewsApi.createOrder({ questionSetId: qs.id });
      if (order.isFreeAccessGranted) {
        setAlertBanner({ type: 'success', text: 'Free access granted to question set.' });
        await loadData();
        const updated = await interviewsApi.getQuestionSet(qs.id);
        setSelectedQuestionSet(updated);
        return;
      }

      const verify = await interviewsApi.verifyPayment({ questionSetId: qs.id, orderId: order.orderId });
      if (verify.success) {
        setAlertBanner({ type: 'success', text: `Unlocked question set "${qs.title}"!` });
        await loadData();
        const updated = await interviewsApi.getQuestionSet(qs.id);
        setSelectedQuestionSet(updated);
      }
    } catch (err: any) {
      setAlertBanner({ type: 'error', text: err.message || 'Payment unlock failed.' });
    }
  };

  const handleSubmitExperience = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }

    try {
      setIsSubmitting(true);
      await interviewsApi.submitExperience({
        companyId: submitCompanyId,
        roleTitle: submitRole,
        experienceLevel: submitLevel,
        difficultyLevel: submitDiff,
        verdict: submitVerdict,
        offeredCompensation: submitCtc,
        title: `${submitRole} Interview Experience`,
        overview: submitOverview,
        candidateTips: submitTips,
        keyTakeaways: 'Consistent DSA practice, clear explanation of thought process.',
        candidateDisplayName: user.email?.split('@')[0] || 'Candidate',
        rounds: [
          {
            roundNumber: 1,
            roundName: submitRoundName,
            roundType: 'Technical',
            durationMinutes: '45 mins',
            difficulty: submitDiff,
            description: submitOverview,
            questionsAsked: submitRoundQuestions,
            solutionsOrTips: submitTips,
          },
        ],
      });

      setIsSubmitModalOpen(false);
      setAlertBanner({
        type: 'success',
        text: 'Thank you! Your interview experience has been submitted and is pending admin approval.',
      });
      // reset form
      setSubmitOverview('');
      setSubmitTips('');
      setSubmitRoundQuestions('');
    } catch (err: any) {
      alert(err.message || 'Submission failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Hero Header (Compact) */}
      <div className="relative rounded-2xl bg-gradient-to-r from-purple-700 via-indigo-700 to-blue-700 px-6 py-5 sm:px-8 sm:py-6 text-white shadow-md overflow-hidden">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-md text-[10px] font-bold uppercase tracking-wider text-purple-200">
              <Sparkles className="w-3 h-3 text-purple-300" />
              Real Tech Interview Experiences & Question Bank
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Crack Top Tech Company Interviews
            </h1>
            <p className="text-purple-100 text-xs sm:text-sm leading-normal">
              Candidate insights from Google, Microsoft, Amazon, TCS & top startups. Round-by-round breakdown & curated question sets.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0 pt-2 md:pt-0">
            <button
              onClick={() => setIsSubmitModalOpen(true)}
              className="px-3.5 py-2 bg-white text-purple-900 rounded-xl text-xs font-bold hover:bg-purple-50 transition flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" /> Share Experience
            </button>
            <div className="hidden sm:flex flex-col text-[11px] text-purple-200 border-l border-white/15 pl-3 space-y-0.5">
              <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-emerald-300" /> Verified Submissions</span>
              <span className="flex items-center gap-1"><Award className="w-3 h-3 text-emerald-300" /> Real Round Questions</span>
            </div>
          </div>
        </div>
      </div>

      {alertBanner && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between ${
            alertBanner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <p className="text-sm font-semibold">{alertBanner.text}</p>
          </div>
          <button
            onClick={() => setAlertBanner(null)}
            className="text-xs font-bold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Tabs & Controls */}
      <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        {/* Module Switcher */}
        <div className="flex items-center p-1 bg-slate-100 rounded-xl w-fit">
          <button
            onClick={() => setActiveTab('experiences')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-2 ${
              activeTab === 'experiences'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MessagesSquare className="w-4 h-4 text-purple-600" />
            Interview Experiences ({experiences.length})
          </button>
          <button
            onClick={() => setActiveTab('questions')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-2 ${
              activeTab === 'questions'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileQuestion className="w-4 h-4 text-indigo-600" />
            Question Sets & Practice ({questionSets.length})
          </button>
        </div>

        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder={
              activeTab === 'experiences'
                ? 'Search company, role title, keyword...'
                : 'Search question topic, role, company...'
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:border-transparent shadow-xs"
          />
        </div>
      </div>

      {/* Company Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <button
          onClick={() => setSelectedCompanyId('all')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 ${
            selectedCompanyId === 'all'
              ? 'bg-purple-600 text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          All Companies
        </button>
        {companies.map((comp) => (
          <button
            key={comp.id}
            onClick={() => setSelectedCompanyId(comp.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-2 ${
              selectedCompanyId === comp.id
                ? 'bg-purple-600 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {comp.logoUrl ? (
              <img src={comp.logoUrl} alt={comp.name} className="w-4 h-4 object-contain rounded" />
            ) : (
              <Building2 className="w-3.5 h-3.5 text-slate-500" />
            )}
            <span>{comp.name}</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
              selectedCompanyId === comp.id ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
            }`}>
              {activeTab === 'experiences' ? comp.experienceCount : comp.questionCount}
            </span>
          </button>
        ))}
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <div className="w-10 h-10 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-500 font-medium">Loading interview data...</p>
        </div>
      ) : activeTab === 'experiences' ? (
        /* Experiences Tab */
        experiences.length === 0 ? (
          <div className="p-12 text-center rounded-2xl bg-white border border-slate-200 space-y-3">
            <MessagesSquare className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-800">No Interview Experiences Found</h3>
            <p className="text-xs text-slate-500">Be the first to share an interview experience for this company!</p>
            <button
              onClick={() => setIsSubmitModalOpen(true)}
              className="mt-2 px-4 py-2 bg-purple-600 text-white rounded-xl text-xs font-bold hover:bg-purple-700 transition"
            >
              Share Experience
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {experiences.map((exp) => (
              <div
                key={exp.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs hover:border-purple-300 hover:shadow-md transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-6 group"
              >
                <div className="space-y-3 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800">
                      {exp.companyLogoUrl && (
                        <img src={exp.companyLogoUrl} alt={exp.companyName} className="w-4 h-4 object-contain" />
                      )}
                      <span>{exp.companyName}</span>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded text-[11px] font-extrabold ${
                        exp.verdict.toLowerCase() === 'offered' || exp.verdict.toLowerCase() === 'accepted'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {exp.verdict}
                    </span>

                    <span className="px-2.5 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-600">
                      {exp.difficultyLevel} Difficulty
                    </span>

                    <span className="px-2.5 py-0.5 rounded text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-100">
                      {exp.experienceLevel}
                    </span>

                    {exp.isPremium && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1">
                        <Lock className="w-3 h-3" /> Premium
                      </span>
                    )}
                  </div>

                  <div>
                    <h3
                      onClick={() => setSelectedExperience(exp)}
                      className="text-base font-bold text-slate-900 group-hover:text-purple-600 cursor-pointer transition-colors"
                    >
                      {exp.title}
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                      {exp.previewSnippet || exp.overview}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 text-[11px] text-slate-400 font-medium pt-1">
                    <span className="text-slate-600 font-semibold">{exp.candidateDisplayName}</span>
                    <span>•</span>
                    <span className="text-emerald-700 font-bold">{exp.offeredCompensation}</span>
                    <span>•</span>
                    <span>{exp.rounds.length} Interview Rounds</span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Eye className="w-3 h-3" /> {exp.viewCount} Views
                    </span>
                  </div>
                </div>

                {/* Right Action */}
                <div className="flex md:flex-col items-center md:items-end justify-between w-full md:w-auto shrink-0 gap-3 pt-4 md:pt-0 border-t md:border-t-0 border-slate-100">
                  <div className="text-left md:text-right">
                    {exp.isPremium && !exp.hasAccess ? (
                      <div className="text-sm font-black text-slate-900">₹{exp.priceInInr}</div>
                    ) : (
                      <span className="text-xs font-bold text-emerald-600">Free Access</span>
                    )}
                  </div>

                  <button
                    onClick={() => setSelectedExperience(exp)}
                    className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    View Experience
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        /* Question Sets Tab */
        questionSets.length === 0 ? (
          <div className="p-12 text-center rounded-2xl bg-white border border-slate-200 space-y-3">
            <FileQuestion className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-800">No Question Sets Found</h3>
            <p className="text-xs text-slate-500">Try adjusting your filters or search terms.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {questionSets.map((qs) => (
              <div
                key={qs.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100 uppercase tracking-wide">
                      {qs.category} Questions
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      {qs.totalQuestions} Questions Included
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 leading-snug">
                    {qs.title}
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {qs.subtitle}
                  </p>

                  <div className="flex flex-wrap gap-2 pt-1 text-xs">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                      Target: {qs.targetRole}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                      Level: {qs.difficulty}
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    {qs.isPremium && !qs.hasAccess ? (
                      <span className="text-base font-black text-slate-900">₹{qs.priceInInr}</span>
                    ) : (
                      <span className="text-xs font-bold text-emerald-600">Unlocked & Ready</span>
                    )}
                  </div>

                  <button
                    onClick={() => {
                      setSelectedQuestionSet(qs);
                      setExpandedQuestionId(qs.questions?.[0]?.id || null);
                    }}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
                  >
                    Start Practice
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* Experience Details Modal */}
      {selectedExperience && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-purple-600 uppercase tracking-wide">
                    {selectedExperience.companyName}
                  </span>
                  <span className="text-xs text-slate-400">•</span>
                  <span className="text-xs font-bold text-emerald-600">
                    {selectedExperience.verdict} ({selectedExperience.offeredCompensation})
                  </span>
                </div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  {selectedExperience.title}
                </h2>
                <p className="text-xs text-slate-500">
                  Candidate: {selectedExperience.candidateDisplayName} • Level: {selectedExperience.experienceLevel}
                </p>
              </div>

              <button
                onClick={() => setSelectedExperience(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Overview & Tips */}
            <div className="space-y-4 text-xs text-slate-700">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                <h4 className="font-bold text-slate-900 uppercase tracking-wider text-[11px]">Overview & Preparation Timeline</h4>
                <p className="leading-relaxed">{selectedExperience.overview}</p>
              </div>

              {selectedExperience.candidateTips && (
                <div className="p-4 rounded-xl bg-purple-50/50 border border-purple-100 space-y-1.5">
                  <h4 className="font-bold text-purple-900 uppercase tracking-wider text-[11px]">Key Candidate Advice & Winning Tips</h4>
                  <p className="leading-relaxed whitespace-pre-line text-purple-950">{selectedExperience.candidateTips}</p>
                </div>
              )}
            </div>

            {/* Rounds List */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Interview Rounds Breakdown ({selectedExperience.rounds.length} Rounds)
              </h3>

              <div className="space-y-3">
                {selectedExperience.rounds.map((round) => (
                  <div key={round.id} className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                      <span className="text-purple-600">{round.roundName}</span>
                      <span className="text-slate-500 font-medium">{round.durationMinutes} • {round.difficulty}</span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      {round.description}
                    </p>

                    {round.questionsAsked && (
                      <div className="pt-2 text-xs border-t border-slate-100 space-y-1">
                        <span className="font-bold text-slate-800">Questions Asked:</span>
                        <p className="text-slate-700 whitespace-pre-line bg-slate-50 p-2.5 rounded-lg font-mono text-[11px]">
                          {round.questionsAsked}
                        </p>
                      </div>
                    )}

                    {round.solutionsOrTips && (
                      <div className="text-xs text-emerald-800 bg-emerald-50/60 p-2.5 rounded-lg border border-emerald-100">
                        <span className="font-bold">Solution Approach & Tips: </span>
                        {round.solutionsOrTips}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Unlock Banner if premium and not yet purchased */}
            {selectedExperience.isPremium && !selectedExperience.hasAccess && (
              <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                    <Lock className="w-4 h-4 text-amber-700" /> Unlock Full Round Explanations
                  </div>
                  <p className="text-[11px] text-amber-800">
                    Get unmasked access to all questions, solutions, and interview tips for ₹{selectedExperience.priceInInr}.
                  </p>
                </div>
                <button
                  onClick={() => handleUnlockExperience(selectedExperience)}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl transition shadow-xs shrink-0"
                >
                  Unlock for ₹{selectedExperience.priceInInr}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Question Set Practice Modal */}
      {selectedQuestionSet && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-bold text-indigo-600 uppercase tracking-wide">
                  {selectedQuestionSet.category} Interview Practice Mode
                </span>
                <h2 className="text-xl font-extrabold text-slate-900 mt-1">
                  {selectedQuestionSet.title}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Role: {selectedQuestionSet.targetRole} • Difficulty: {selectedQuestionSet.difficulty}
                </p>
              </div>

              <button
                onClick={() => setSelectedQuestionSet(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Questions Accordion */}
            <div className="space-y-3">
              {selectedQuestionSet.questions.map((q, idx) => {
                const isExpanded = expandedQuestionId === q.id;
                return (
                  <div
                    key={q.id}
                    className="rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-2xs"
                  >
                    <button
                      onClick={() => setExpandedQuestionId(isExpanded ? null : q.id)}
                      className="w-full p-4 text-left flex items-start justify-between gap-4 hover:bg-slate-50 transition"
                    >
                      <div className="flex items-start gap-3">
                        <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-50 text-indigo-700 font-bold text-xs shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <div>
                          <h4 className="text-xs font-bold text-slate-900 leading-snug">
                            {q.questionText}
                          </h4>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {q.questionType} • {q.difficulty}
                          </span>
                        </div>
                      </div>

                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="p-4 bg-slate-50/80 border-t border-slate-100 space-y-3 text-xs">
                        {/* Options if MCQ */}
                        {q.optionsJson && (
                          <div className="space-y-1.5">
                            <span className="font-bold text-slate-700">Options:</span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {JSON.parse(q.optionsJson || '[]').map((opt: string, i: number) => (
                                <div
                                  key={i}
                                  className={`p-2 rounded-lg border text-xs font-medium ${
                                    opt === q.correctOption
                                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                      : 'bg-white border-slate-200 text-slate-700'
                                  }`}
                                >
                                  {opt}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="space-y-1">
                          <span className="font-bold text-slate-800">Model Answer & Explanation:</span>
                          <p className="text-slate-700 leading-relaxed whitespace-pre-line bg-white p-3 rounded-xl border border-slate-200">
                            {q.answerAndExplanation}
                          </p>
                        </div>

                        {q.codeSnippet && (
                          <div className="space-y-1">
                            <span className="font-bold text-slate-800">Optimal Code Implementation:</span>
                            <pre className="p-3 rounded-xl bg-slate-900 text-slate-100 text-[11px] font-mono overflow-x-auto">
                              {q.codeSnippet}
                            </pre>
                          </div>
                        )}

                        {q.interviewerTips && (
                          <div className="p-3 rounded-xl bg-amber-50 text-amber-900 border border-amber-200">
                            <span className="font-bold">Interviewer Tip: </span>
                            {q.interviewerTips}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {selectedQuestionSet.isPremium && !selectedQuestionSet.hasAccess && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between">
                <span className="text-xs font-bold text-amber-900">Unlock All Questions – ₹{selectedQuestionSet.priceInInr}</span>
                <button
                  onClick={() => handleUnlockQuestionSet(selectedQuestionSet)}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition"
                >
                  Unlock Set
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Share Experience Submission Modal */}
      {isSubmitModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSubmitExperience}
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 sm:p-8 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Share Your Interview Experience</h3>
                <p className="text-xs text-slate-500">Help fellow candidates prepare. Real submissions earn community credits!</p>
              </div>
              <button
                type="button"
                onClick={() => setIsSubmitModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Company</label>
                <select
                  value={submitCompanyId}
                  onChange={(e) => setSubmitCompanyId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                  required
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Role Title</label>
                <input
                  type="text"
                  value={submitRole}
                  onChange={(e) => setSubmitRole(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Experience Level</label>
                <select
                  value={submitLevel}
                  onChange={(e) => setSubmitLevel(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="Fresher (0-1 yrs)">Fresher (0-1 yrs)</option>
                  <option value="1-3 yrs">1-3 yrs</option>
                  <option value="3-5 yrs">3-5 yrs</option>
                  <option value="5+ yrs">5+ yrs</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Interview Verdict</label>
                <select
                  value={submitVerdict}
                  onChange={(e) => setSubmitVerdict(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="Offered">Offered</option>
                  <option value="Accepted">Accepted</option>
                  <option value="Rejected">Rejected</option>
                  <option value="Pending">Pending / In Progress</option>
                </select>
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-bold text-slate-700 mb-1">Offered Compensation / CTC (Optional)</label>
              <input
                type="text"
                placeholder="e.g. ₹18 LPA (Base ₹14L + Stocks)"
                value={submitCtc}
                onChange={(e) => setSubmitCtc(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200"
              />
            </div>

            <div className="text-xs">
              <label className="block font-bold text-slate-700 mb-1">Overview & Timeline</label>
              <textarea
                rows={3}
                placeholder="How did you apply (referral, career portal)? How many rounds were conducted?"
                value={submitOverview}
                onChange={(e) => setSubmitOverview(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200"
                required
              />
            </div>

            <div className="text-xs space-y-2 border-t border-slate-100 pt-3">
              <label className="block font-bold text-slate-900">Key Round Details</label>
              <input
                type="text"
                placeholder="Round Title (e.g. Round 1: Coding & Data Structures)"
                value={submitRoundName}
                onChange={(e) => setSubmitRoundName(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 mb-2"
                required
              />
              <textarea
                rows={3}
                placeholder="Specific questions asked, algorithms tested, edge cases explored..."
                value={submitRoundQuestions}
                onChange={(e) => setSubmitRoundQuestions(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200"
                required
              />
            </div>

            <div className="text-xs">
              <label className="block font-bold text-slate-700 mb-1">Your Tips for Future Candidates</label>
              <textarea
                rows={2}
                placeholder="What should other candidates focus on to succeed?"
                value={submitTips}
                onChange={(e) => setSubmitTips(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsSubmitModalOpen(false)}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                {isSubmitting ? 'Submitting...' : 'Submit Experience'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
