import React, { useState, useEffect } from 'react';
import {
  MessagesSquare,
  Building2,
  FileQuestion,
  Plus,
  Trash2,
  Edit,
  CheckCircle2,
  XCircle,
  Eye,
  Search,
  Check,
  X,
  Lock,
  DollarSign
} from 'lucide-react';
import { interviewsApi } from '../api/interviewsApi';
import { showSuccessAlert, showErrorAlert, showDeleteConfirm, showToast } from '../utils/sweetAlert';
import type {
  InterviewCompany,
  InterviewExperience,
  InterviewQuestionSet,
  InterviewOrderAdmin
} from '../types/interviews';

export const AdminInterviewsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'experiences' | 'questions' | 'companies' | 'orders'>('experiences');
  const [experiences, setExperiences] = useState<InterviewExperience[]>([]);
  const [questionSets, setQuestionSets] = useState<InterviewQuestionSet[]>([]);
  const [companies, setCompanies] = useState<InterviewCompany[]>([]);
  const [orders, setOrders] = useState<InterviewOrderAdmin[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Moderation filter
  const [moderationFilter, setModerationFilter] = useState<string>('all');

  // Company Modal
  const [isCompanyModalOpen, setIsCompanyModalOpen] = useState<boolean>(false);
  const [companyName, setCompanyName] = useState<string>('');
  const [companyLogoUrl, setCompanyLogoUrl] = useState<string>('');
  const [companyIndustry, setCompanyIndustry] = useState<string>('Technology');
  const [companyWebsite, setCompanyWebsite] = useState<string>('');
  const [companyDesc, setCompanyDesc] = useState<string>('');

  // Question Set Modal
  const [isQuestionModalOpen, setIsQuestionModalOpen] = useState<boolean>(false);
  const [qSetTitle, setQSetTitle] = useState<string>('');
  const [qSetSubtitle, setQSetSubtitle] = useState<string>('');
  const [qSetCompanyId, setQSetCompanyId] = useState<string>('');
  const [qSetRole, setQSetRole] = useState<string>('Software Engineer');
  const [qSetCategory, setQSetCategory] = useState<string>('Technical');
  const [qSetDiff, setQSetDiff] = useState<string>('Intermediate');
  const [qSetPrice, setQSetPrice] = useState<number>(49);
  const [q1Text, setQ1Text] = useState<string>('');
  const [q1Answer, setQ1Answer] = useState<string>('');
  const [q1Code, setQ1Code] = useState<string>('');

  useEffect(() => {
    loadData();
  }, [activeTab, moderationFilter]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [comps, exps, qSets, ords] = await Promise.all([
        interviewsApi.getCompanies(),
        interviewsApi.adminGetExperiences(moderationFilter === 'all' ? undefined : moderationFilter),
        interviewsApi.getQuestionSets(),
        interviewsApi.adminGetOrders(),
      ]);
      setCompanies(comps);
      setExperiences(exps);
      setQuestionSets(qSets);
      setOrders(ords);

      if (comps.length > 0 && !qSetCompanyId) {
        setQSetCompanyId(comps[0].id);
      }
    } catch (err) {
      console.error('Failed to load admin interview data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleModerate = async (id: string, status: string) => {
    try {
      await interviewsApi.adminModerateExperience(id, status);
      await loadData();
      showToast(`Experience ${status.toLowerCase()} successfully.`);
    } catch (err: any) {
      showErrorAlert('Moderation Failed', err.message || 'Moderation action failed.');
    }
  };

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await interviewsApi.adminCreateCompany({
        name: companyName,
        slug: companyName.toLowerCase().replace(/ /g, '-'),
        logoUrl: companyLogoUrl || 'https://logo.clearbit.com/google.com',
        industry: companyIndustry,
        website: companyWebsite,
        description: companyDesc,
        isActive: true,
      });
      setIsCompanyModalOpen(false);
      setCompanyName('');
      setCompanyLogoUrl('');
      setCompanyWebsite('');
      setCompanyDesc('');
      await loadData();
      showToast('Company profile created successfully.');
    } catch (err: any) {
      showErrorAlert('Company Error', err.message || 'Failed to create company.');
    }
  };

  const handleDeleteCompany = async (id: string) => {
    const confirmed = await showDeleteConfirm('this company profile');
    if (!confirmed) return;
    try {
      await interviewsApi.adminDeleteCompany(id);
      await loadData();
      showToast('Company deleted successfully.');
    } catch (err: any) {
      showErrorAlert('Delete Failed', err.message || 'Failed to delete company.');
    }
  };

  const handleSaveQuestionSet = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const questionsPayload = [
        {
          questionNumber: 1,
          questionText: q1Text || 'What is the runtime complexity of Quicksort in worst case, and how can you avoid it?',
          questionType: 'Descriptive',
          answerAndExplanation: q1Answer || 'Worst case is O(N^2) when chosen pivot is repeatedly the smallest or largest element. To avoid it, use randomized pivot selection or Median-of-Three pivot selection.',
          codeSnippet: q1Code || '',
          interviewerTips: 'Discuss 3-way partitioning (Dutch National Flag) when duplicate keys exist.',
          difficulty: 'Medium',
          isPreviewAllowed: true,
        },
      ];

      await interviewsApi.adminCreateQuestionSet({
        title: qSetTitle,
        subtitle: qSetSubtitle,
        companyId: qSetCompanyId || undefined,
        targetRole: qSetRole,
        category: qSetCategory,
        difficulty: qSetDiff,
        isPremium: qSetPrice > 0,
        priceInInr: qSetPrice,
        isPublished: true,
        isFeatured: false,
        questions: questionsPayload,
      });

      setIsQuestionModalOpen(false);
      setQSetTitle('');
      setQSetSubtitle('');
      setQ1Text('');
      setQ1Answer('');
      setQ1Code('');
      await loadData();
      showSuccessAlert('Question Set Created', 'The question set has been added to the library.');
    } catch (err: any) {
      showErrorAlert('Creation Error', err.message || 'Failed to create question set.');
    }
  };

  const handleDeleteQuestionSet = async (id: string) => {
    const confirmed = await showDeleteConfirm('this question set');
    if (!confirmed) return;
    try {
      await interviewsApi.adminDeleteQuestionSet(id);
      await loadData();
      showToast('Question set deleted.');
    } catch (err: any) {
      showErrorAlert('Delete Failed', err.message || 'Failed to delete question set.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <MessagesSquare className="w-6 h-6 text-purple-600" />
            Interview Experience & Question Bank Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Review user submissions, moderate interview experiences, manage company profiles, and curate question banks.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'companies' ? (
            <button
              onClick={() => setIsCompanyModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-4 h-4" /> Add Company
            </button>
          ) : activeTab === 'questions' ? (
            <button
              onClick={() => setIsQuestionModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-4 h-4" /> Add Question Set
            </button>
          ) : null}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center p-1 bg-slate-100 rounded-xl w-fit">
        <button
          onClick={() => setActiveTab('experiences')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
            activeTab === 'experiences' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          Experiences & Moderation ({experiences.length})
        </button>
        <button
          onClick={() => setActiveTab('questions')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
            activeTab === 'questions' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          Question Sets ({questionSets.length})
        </button>
        <button
          onClick={() => setActiveTab('companies')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
            activeTab === 'companies' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          Target Companies ({companies.length})
        </button>
        <button
          onClick={() => setActiveTab('orders')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
            activeTab === 'orders' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          Access Orders ({orders.length})
        </button>
      </div>

      {/* Tab 1: Experiences & Moderation Queue */}
      {activeTab === 'experiences' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500">Filter Moderation:</span>
            {['all', 'pending', 'approved', 'rejected'].map((st) => (
              <button
                key={st}
                onClick={() => setModerationFilter(st)}
                className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${
                  moderationFilter === st
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Experience Title</th>
                  <th className="px-5 py-3">Company</th>
                  <th className="px-5 py-3">Role / Level</th>
                  <th className="px-5 py-3">Verdict</th>
                  <th className="px-5 py-3">Moderation</th>
                  <th className="px-5 py-3 text-right">Review Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {experiences.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-5 py-4">
                      <div className="font-bold text-slate-900">{exp.title}</div>
                      <div className="text-[11px] text-slate-400">By {exp.candidateDisplayName}</div>
                    </td>
                    <td className="px-5 py-4 font-semibold text-purple-700">{exp.companyName}</td>
                    <td className="px-5 py-4 text-slate-600">
                      <div>{exp.roleTitle}</div>
                      <div className="text-[10px] text-slate-400">{exp.experienceLevel}</div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-bold text-emerald-700">{exp.verdict}</span>
                      <div className="text-[10px] text-slate-400">{exp.offeredCompensation}</div>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                          exp.moderationStatus.toLowerCase() === 'approved'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : exp.moderationStatus.toLowerCase() === 'pending'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {exp.moderationStatus}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right space-x-1.5">
                      {exp.moderationStatus.toLowerCase() !== 'approved' && (
                        <button
                          onClick={() => handleModerate(exp.id, 'Approved')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold transition"
                        >
                          Approve
                        </button>
                      )}
                      {exp.moderationStatus.toLowerCase() !== 'rejected' && (
                        <button
                          onClick={() => handleModerate(exp.id, 'Rejected')}
                          className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-bold transition"
                        >
                          Reject
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Question Sets */}
      {activeTab === 'questions' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Set Title</th>
                <th className="px-5 py-3">Company</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Difficulty</th>
                <th className="px-5 py-3">Price</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {questionSets.map((qs) => (
                <tr key={qs.id} className="hover:bg-slate-50/80 transition">
                  <td className="px-5 py-4">
                    <div className="font-bold text-slate-900">{qs.title}</div>
                    <div className="text-[11px] text-slate-400">{qs.subtitle}</div>
                  </td>
                  <td className="px-5 py-4 font-semibold text-slate-700">{qs.companyName}</td>
                  <td className="px-5 py-4 text-indigo-600 font-semibold">{qs.category}</td>
                  <td className="px-5 py-4 text-slate-500">{qs.difficulty}</td>
                  <td className="px-5 py-4 font-bold text-slate-900">
                    {qs.isPremium ? `₹${qs.priceInInr}` : 'Free'}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      onClick={() => handleDeleteQuestionSet(qs.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 3: Target Companies */}
      {activeTab === 'companies' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {companies.map((comp) => (
            <div key={comp.id} className="p-5 rounded-2xl bg-white border border-slate-200 flex items-start justify-between shadow-xs">
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <img
                    src={comp.logoUrl}
                    alt={comp.name}
                    className="w-10 h-10 object-contain p-1 rounded-xl bg-slate-50 border border-slate-200"
                  />
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">{comp.name}</h3>
                    <p className="text-[11px] text-slate-500">{comp.industry}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 font-bold text-[10px]">
                    {comp.experienceCount} Experiences
                  </span>
                  <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold text-[10px]">
                    {comp.questionCount} Questions
                  </span>
                </div>
              </div>

              <button
                onClick={() => handleDeleteCompany(comp.id)}
                className="p-1 text-slate-400 hover:text-rose-600"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Tab 4: Orders */}
      {activeTab === 'orders' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Order ID</th>
                <th className="px-5 py-3">User Email</th>
                <th className="px-5 py-3">Purchased Item</th>
                <th className="px-5 py-3">Item Type</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                    No interview unlock purchases recorded yet.
                  </td>
                </tr>
              ) : (
                orders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-5 py-4 font-mono text-[11px] text-slate-600">{ord.paymentOrderId}</td>
                    <td className="px-5 py-4 font-bold text-slate-900">{ord.userEmail}</td>
                    <td className="px-5 py-4 font-semibold text-purple-700">{ord.itemTitle}</td>
                    <td className="px-5 py-4 text-slate-500">{ord.itemType}</td>
                    <td className="px-5 py-4 font-extrabold text-slate-900">₹{ord.amountPaid}</td>
                    <td className="px-5 py-4 text-slate-500 text-[11px]">
                      {new Date(ord.purchasedAt).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Company Modal */}
      {isCompanyModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCompany}
            className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Add Target Company</h3>
              <button
                type="button"
                onClick={() => setIsCompanyModalOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Company Name</label>
              <input
                type="text"
                placeholder="e.g. Netflix, Meta, Adobe"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Logo URL (PNG / SVG)</label>
              <input
                type="text"
                placeholder="https://..."
                value={companyLogoUrl}
                onChange={(e) => setCompanyLogoUrl(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Industry</label>
              <input
                type="text"
                value={companyIndustry}
                onChange={(e) => setCompanyIndustry(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Careers Website</label>
              <input
                type="text"
                placeholder="https://company.com/careers"
                value={companyWebsite}
                onChange={(e) => setCompanyWebsite(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsCompanyModalOpen(false)}
                className="px-3 py-1.5 rounded-lg text-slate-600 font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-purple-600 text-white font-bold shadow-xs"
              >
                Save Company
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Question Set Modal */}
      {isQuestionModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveQuestionSet}
            className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Create Question Set</h3>
              <button
                type="button"
                onClick={() => setIsQuestionModalOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Set Title</label>
              <input
                type="text"
                placeholder="e.g. Top 25 Dynamic Programming Questions"
                value={qSetTitle}
                onChange={(e) => setQSetTitle(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Subtitle</label>
              <input
                type="text"
                value={qSetSubtitle}
                onChange={(e) => setQSetSubtitle(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Company</label>
                <select
                  value={qSetCompanyId}
                  onChange={(e) => setQSetCompanyId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Category</label>
                <select
                  value={qSetCategory}
                  onChange={(e) => setQSetCategory(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="Technical">Technical</option>
                  <option value="HR">HR / Behavioral</option>
                  <option value="Aptitude">Aptitude</option>
                  <option value="Coding">Coding</option>
                  <option value="System Design">System Design</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Target Role</label>
                <input
                  type="text"
                  value={qSetRole}
                  onChange={(e) => setQSetRole(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Price (₹ INR, 0 for free)</label>
                <input
                  type="number"
                  value={qSetPrice}
                  onChange={(e) => setQSetPrice(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <span className="font-bold text-slate-900 block">Question 1 Definition</span>
              <input
                type="text"
                placeholder="Question statement"
                value={q1Text}
                onChange={(e) => setQ1Text(e.target.value)}
                className="w-full p-2 rounded-lg border border-slate-200"
                required
              />
              <textarea
                rows={2}
                placeholder="Answer and explanation breakdown"
                value={q1Answer}
                onChange={(e) => setQ1Answer(e.target.value)}
                className="w-full p-2 rounded-lg border border-slate-200"
                required
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsQuestionModalOpen(false)}
                className="px-3 py-1.5 rounded-lg text-slate-600 font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-purple-600 text-white font-bold shadow-xs"
              >
                Save Question Set
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
