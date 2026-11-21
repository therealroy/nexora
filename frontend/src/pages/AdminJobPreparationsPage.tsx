import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  Plus,
  Edit2,
  Trash2,
  Layers,
  Video,
  FileText,
  HelpCircle,
  BookOpen,
  Code,
  Link as LinkIcon,
  AlertCircle,
  X,
  ExternalLink,
  RefreshCw,
  Search,
  Play
} from 'lucide-react';
import { jobPreparationApi } from '../api/jobPreparationApi';
import {
  type JobPreparationPackage,
  type CreatePackageRequest,
  normalizePreparationPackage
} from '../types/jobPreparation';
import { showSuccessAlert, showErrorAlert, showDeleteConfirm, showToast } from '../utils/sweetAlert';

type ContentTab = 'videos' | 'notes' | 'questions' | 'topics' | 'assignments' | 'resources';

export const AdminJobPreparationsPage: React.FC = () => {
  const [packages, setPackages] = useState<JobPreparationPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Package Modal (Create / Edit)
  const [isPkgModalOpen, setIsPkgModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState<JobPreparationPackage | null>(null);
  const [pkgFormData, setPkgFormData] = useState<CreatePackageRequest>({
    title: '',
    roleCategory: 'General Software Engineer',
    targetJobId: undefined,
    priceInInr: 99,
    originalPriceInInr: 499,
    summaryDescription: 'Comprehensive curated curriculum with interview questions, video tutorials, and study notes.',
    syllabusRoadmap: 'Overview -> Core Concepts -> Architecture -> Live Coding -> Mock Q&A',
    isActive: true,
    isDraft: false
  });
  const [savingPkg, setSavingPkg] = useState(false);

  // Content Management Modal
  const [activePkgForContent, setActivePkgForContent] = useState<JobPreparationPackage | null>(null);
  const [contentTab, setContentTab] = useState<ContentTab>('videos');
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [savingItem, setSavingItem] = useState(false);

  // Form states for adding content items
  const [videoForm, setVideoForm] = useState({
    title: '',
    videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    category: 'System Design',
    durationMinutes: 45,
    description: '',
    isPreviewAllowed: false,
    sortOrder: 0
  });

  const [noteForm, setNoteForm] = useState({
    title: '',
    topic: 'Architecture & Scalability',
    writtenContent: '',
    pdfFileUrl: '',
    allowDownload: true,
    isPreviewAllowed: false,
    sortOrder: 0
  });

  const [questionForm, setQuestionForm] = useState({
    questionText: '',
    answerExplanation: '',
    category: 'Technical',
    difficultyLevel: 'Medium',
    isPreviewAllowed: false,
    sortOrder: 0
  });

  const [topicForm, setTopicForm] = useState({
    title: '',
    description: '',
    keyTakeaways: 'Key takeaway 1\nKey takeaway 2',
    sortOrder: 0
  });

  const [assignmentForm, setAssignmentForm] = useState({
    title: '',
    problemStatement: '',
    starterCodeOrHints: '',
    estimatedHours: 3,
    sortOrder: 0
  });

  const [resourceForm, setResourceForm] = useState({
    title: '',
    url: '',
    resourceType: 'Official Documentation',
    description: '',
    sortOrder: 0
  });

  const fetchPackages = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await jobPreparationApi.getAllAdminPackages();
      if (res.data?.data) {
        const normalized = (res.data.data as any[]).map(normalizePreparationPackage).filter(Boolean) as JobPreparationPackage[];
        setPackages(normalized);
      }
    } catch (err: any) {
      console.error('Failed to load packages', err);
      setError('Failed to fetch preparation packages. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPackages();
  }, []);

  const openCreateModal = () => {
    setEditingPkg(null);
    setPkgFormData({
      title: '',
      roleCategory: '.NET Developer',
      targetJobId: undefined,
      priceInInr: 79,
      originalPriceInInr: 399,
      summaryDescription: 'Curated technical interview kits, videos, and study guides for this role.',
      syllabusRoadmap: 'Overview -> Architecture -> Core Concepts -> Mock Q&A',
      isActive: true,
      isDraft: false
    });
    setIsPkgModalOpen(true);
  };

  const openEditModal = (pkg: JobPreparationPackage) => {
    setEditingPkg(pkg);
    setPkgFormData({
      title: pkg.title,
      roleCategory: pkg.roleCategory,
      targetJobId: pkg.targetJobId,
      priceInInr: pkg.priceInInr,
      originalPriceInInr: pkg.originalPriceInInr || 0,
      summaryDescription: pkg.summaryDescription,
      syllabusRoadmap: pkg.syllabusRoadmap || '',
      isActive: pkg.isActive,
      isDraft: pkg.isDraft
    });
    setIsPkgModalOpen(true);
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPkg(true);
    try {
      if (editingPkg) {
        await jobPreparationApi.updatePackage(editingPkg.id, pkgFormData);
      } else {
        await jobPreparationApi.createPackage(pkgFormData);
      }
      setIsPkgModalOpen(false);
      await fetchPackages();
      showSuccessAlert('Package Saved', 'Preparation package has been updated.');
    } catch (err: any) {
      showErrorAlert('Save Error', err.response?.data?.message || 'Failed to save preparation package.');
    } finally {
      setSavingPkg(false);
    }
  };

  const handleDeletePackage = async (pkg: JobPreparationPackage) => {
    const confirmed = await showDeleteConfirm(`"${pkg.title}" and all its materials`);
    if (!confirmed) {
      return;
    }
    try {
      await jobPreparationApi.deletePackage(pkg.id);
      await fetchPackages();
      if (activePkgForContent?.id === pkg.id) {
        setActivePkgForContent(null);
      }
      showToast('Package deleted successfully.');
    } catch (err: any) {
      showErrorAlert('Delete Error', err.response?.data?.message || 'Failed to delete package.');
    }
  };

  const openContentModal = async (pkg: JobPreparationPackage) => {
    try {
      const res = await jobPreparationApi.getAdminPackageDetails(pkg.id);
      setActivePkgForContent(normalizePreparationPackage(res.data?.data) || pkg);
      setContentTab('videos');
      setIsAddingItem(false);
    } catch (err) {
      setActivePkgForContent(pkg);
      setContentTab('videos');
      setIsAddingItem(false);
    }
  };

  const refreshActivePackage = async () => {
    if (!activePkgForContent) return;
    try {
      const res = await jobPreparationApi.getAdminPackageDetails(activePkgForContent.id);
      setActivePkgForContent(normalizePreparationPackage(res.data?.data) || activePkgForContent);
      fetchPackages();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePkgForContent) return;
    setSavingItem(true);
    try {
      if (contentTab === 'videos') {
        await jobPreparationApi.addVideo(activePkgForContent.id, videoForm);
        setVideoForm({
          title: '',
          videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          category: 'System Design',
          durationMinutes: 45,
          description: '',
          isPreviewAllowed: false,
          sortOrder: 0
        });
      } else if (contentTab === 'notes') {
        await jobPreparationApi.addNote(activePkgForContent.id, noteForm);
        setNoteForm({
          title: '',
          topic: 'Architecture & Scalability',
          writtenContent: '',
          pdfFileUrl: '',
          allowDownload: true,
          isPreviewAllowed: false,
          sortOrder: 0
        });
      } else if (contentTab === 'questions') {
        await jobPreparationApi.addQuestion(activePkgForContent.id, questionForm);
        setQuestionForm({
          questionText: '',
          answerExplanation: '',
          category: 'Technical',
          difficultyLevel: 'Medium',
          isPreviewAllowed: false,
          sortOrder: 0
        });
      } else if (contentTab === 'topics') {
        await jobPreparationApi.addTopic(activePkgForContent.id, topicForm);
        setTopicForm({
          title: '',
          description: '',
          keyTakeaways: 'Key takeaway 1\nKey takeaway 2',
          sortOrder: 0
        });
      } else if (contentTab === 'assignments') {
        await jobPreparationApi.addAssignment(activePkgForContent.id, assignmentForm);
        setAssignmentForm({
          title: '',
          problemStatement: '',
          starterCodeOrHints: '',
          estimatedHours: 3,
          sortOrder: 0
        });
      } else if (contentTab === 'resources') {
        await jobPreparationApi.addResource(activePkgForContent.id, resourceForm);
        setResourceForm({
          title: '',
          url: '',
          resourceType: 'Official Documentation',
          description: '',
          sortOrder: 0
        });
      }
      setIsAddingItem(false);
      await refreshActivePackage();
      showToast('Item added successfully.');
    } catch (err: any) {
      showErrorAlert('Error', err.response?.data?.message || 'Failed to add content item.');
    } finally {
      setSavingItem(false);
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!activePkgForContent) return;
    const confirmed = await showDeleteConfirm('this content item');
    if (!confirmed) return;
    try {
      if (contentTab === 'videos') await jobPreparationApi.deleteVideo(activePkgForContent.id, itemId);
      else if (contentTab === 'notes') await jobPreparationApi.deleteNote(activePkgForContent.id, itemId);
      else if (contentTab === 'questions') await jobPreparationApi.deleteQuestion(activePkgForContent.id, itemId);
      else if (contentTab === 'topics') await jobPreparationApi.deleteTopic(activePkgForContent.id, itemId);
      else if (contentTab === 'assignments') await jobPreparationApi.deleteAssignment(activePkgForContent.id, itemId);
      else if (contentTab === 'resources') await jobPreparationApi.deleteResource(activePkgForContent.id, itemId);
      await refreshActivePackage();
      showToast('Item deleted successfully.');
    } catch (err: any) {
      showErrorAlert('Delete Error', err.response?.data?.message || 'Failed to delete item.');
    }
  };

  const filteredPackages = packages.filter(
    p =>
      p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.roleCategory.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
          <GraduationCap className="w-7 h-7 text-purple-600" />
          <span>Job Preparation Management</span>
        </h1>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchPackages}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm transition shadow-2xs cursor-pointer"
            title="Refresh packages"
          >
            <RefreshCw className={`w-4 h-4 text-purple-600 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold text-sm shadow-sm transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Prep Package</span>
          </button>
        </div>
      </div>

      {/* Search and Stats bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by role or package title..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
          <span className="px-3 py-1.5 rounded-lg bg-white border border-slate-200">
            Total Packages: <strong className="text-slate-900">{packages.length}</strong>
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700">
            Active: <strong className="text-emerald-900">{packages.filter(p => !p.isDraft && p.isActive).length}</strong>
          </span>
        </div>
      </div>

      {/* Package List Table */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <RefreshCw className="w-8 h-8 text-blue-500 animate-spin mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-600">Loading preparation packages...</p>
        </div>
      ) : error ? (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center text-rose-700">
          <AlertCircle className="w-8 h-8 mx-auto mb-2 text-rose-500" />
          <p className="font-semibold">{error}</p>
          <button
            onClick={fetchPackages}
            className="mt-3 px-4 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      ) : filteredPackages.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <GraduationCap className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No Preparation Packages Found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Get started by creating a curated preparation suite with video tutorials, study notes, and interview Q&As for candidates.
          </p>
          <button
            onClick={openCreateModal}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create First Package
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Package & Role</th>
                  <th className="px-6 py-3.5">Price (INR)</th>
                  <th className="px-6 py-3.5">Curriculum Items</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPackages.map(pkg => (
                  <tr key={pkg.id} className="hover:bg-slate-50/70 transition">
                    <td className="px-6 py-4">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0 mt-0.5">
                          <GraduationCap className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900">{pkg.title}</span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5 font-medium">Role: {pkg.roleCategory}</p>
                          <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{pkg.summaryDescription}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-base font-extrabold text-slate-900">₹{pkg.priceInInr}</span>
                        {pkg.originalPriceInInr && pkg.originalPriceInInr > pkg.priceInInr && (
                          <span className="text-xs text-slate-400 line-through">₹{pkg.originalPriceInInr}</span>
                        )}
                      </div>
                      <span className="text-[10px] text-emerald-600 font-semibold">One-time purchase</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1.5 max-w-xs">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs">
                          <Video className="w-3 h-3 text-red-500" />
                          <span>{pkg.videoCount || 0} vids</span>
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs">
                          <FileText className="w-3 h-3 text-blue-500" />
                          <span>{pkg.noteCount || 0} notes</span>
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs">
                          <HelpCircle className="w-3 h-3 text-amber-500" />
                          <span>{pkg.questionCount || 0} Q&As</span>
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                          !pkg.isDraft && pkg.isActive
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${!pkg.isDraft && pkg.isActive ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                        <span>{!pkg.isDraft && pkg.isActive ? 'Published' : 'Draft'}</span>
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openContentModal(pkg)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-medium text-xs transition cursor-pointer"
                        >
                          <Layers className="w-3.5 h-3.5" />
                          <span>Curate Content</span>
                        </button>
                        <button
                          onClick={() => openEditModal(pkg)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                          title="Edit package settings"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeletePackage(pkg)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          title="Delete package"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Package Modal */}
      {isPkgModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">
                    {editingPkg ? 'Edit Preparation Package' : 'Create New Preparation Package'}
                  </h3>
                  <p className="text-xs text-slate-500">Define role mapping, pricing, and description</p>
                </div>
              </div>
              <button
                onClick={() => setIsPkgModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePackage} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Package Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., .NET Full Stack Developer – Complete Preparation Suite"
                  value={pkgFormData.title}
                  onChange={e => setPkgFormData({ ...pkgFormData, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Target Role Category *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., .NET Developer, Cloud Solutions Architect, React Developer"
                  value={pkgFormData.roleCategory}
                  onChange={e => setPkgFormData({ ...pkgFormData, roleCategory: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Used by our AI matcher to automatically bind this preparation hub to corresponding job postings.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Selling Price (INR ₹) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-bold">₹</span>
                    <input
                      type="number"
                      required
                      min={0}
                      step={1}
                      value={pkgFormData.priceInInr}
                      onChange={e => setPkgFormData({ ...pkgFormData, priceInInr: parseFloat(e.target.value) || 0 })}
                      className="w-full pl-8 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Original Price (INR ₹)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-bold">₹</span>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={pkgFormData.originalPriceInInr || ''}
                      onChange={e => setPkgFormData({ ...pkgFormData, originalPriceInInr: parseFloat(e.target.value) || undefined })}
                      className="w-full pl-8 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-600 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Summary Description *
                </label>
                <textarea
                  rows={2}
                  required
                  value={pkgFormData.summaryDescription}
                  onChange={e => setPkgFormData({ ...pkgFormData, summaryDescription: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center gap-6 pt-2">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!pkgFormData.isDraft}
                    onChange={e => setPkgFormData({ ...pkgFormData, isDraft: !e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                  />
                  <span className="text-sm font-semibold text-slate-800">Publish Immediately</span>
                </label>

                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pkgFormData.isActive}
                    onChange={e => setPkgFormData({ ...pkgFormData, isActive: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                  />
                  <span className="text-sm font-semibold text-slate-800">Active Status</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsPkgModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPkg}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm transition disabled:opacity-50 cursor-pointer"
                >
                  {savingPkg ? 'Saving...' : editingPkg ? 'Update Package' : 'Create Package'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Curate Content Modal */}
      {activePkgForContent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-2xl border border-slate-200 my-6 flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-200">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                    Content Curriculum Studio
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold">
                    ₹{activePkgForContent.priceInInr}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 mt-1">{activePkgForContent.title}</h3>
                <p className="text-xs text-slate-500 mt-0.5">Role Category: {activePkgForContent.roleCategory}</p>
              </div>
              <button
                onClick={() => setActivePkgForContent(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sub-Tabs */}
            <div className="flex items-center gap-1 border-b border-slate-200 pt-3 pb-0 overflow-x-auto">
              {[
                { id: 'videos' as ContentTab, label: 'Video Tutorials', icon: Video, count: activePkgForContent.videos?.length || 0 },
                { id: 'notes' as ContentTab, label: 'Study Notes & PDFs', icon: FileText, count: activePkgForContent.notes?.length || 0 },
                { id: 'questions' as ContentTab, label: 'Interview Q&A', icon: HelpCircle, count: activePkgForContent.questions?.length || 0 },
                { id: 'topics' as ContentTab, label: 'Technical Topics', icon: BookOpen, count: activePkgForContent.topics?.length || 0 },
                { id: 'assignments' as ContentTab, label: 'Assignments', icon: Code, count: activePkgForContent.assignments?.length || 0 },
                { id: 'resources' as ContentTab, label: 'Resources', icon: LinkIcon, count: activePkgForContent.resources?.length || 0 }
              ].map(tab => {
                const Icon = tab.icon;
                const isActive = contentTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setContentTab(tab.id);
                      setIsAddingItem(false);
                    }}
                    className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'border-blue-600 text-blue-600'
                        : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                        isActive ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Modal Body / Items List / Add Form */}
            <div className="flex-1 overflow-y-auto py-4 space-y-4">
              {/* Action Toolbar */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Manage items in this category. Content is protected until candidate unlocks the package.
                </span>
                {!isAddingItem ? (
                  <button
                    onClick={() => setIsAddingItem(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add New {contentTab.slice(0, -1)}</span>
                  </button>
                ) : (
                  <button
                    onClick={() => setIsAddingItem(false)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold"
                  >
                    Cancel Add
                  </button>
                )}
              </div>

              {/* Form to Add Item */}
              {isAddingItem && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3">
                    Add New {contentTab}
                  </h4>
                  <form onSubmit={handleAddItem} className="space-y-3">
                    {contentTab === 'videos' && (
                      <>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">Video Title *</label>
                            <input
                              type="text"
                              required
                              value={videoForm.title}
                              onChange={e => setVideoForm({ ...videoForm, title: e.target.value })}
                              placeholder="e.g. Master ASP.NET Core Clean Architecture"
                              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">Category / Topic</label>
                            <input
                              type="text"
                              value={videoForm.category}
                              onChange={e => setVideoForm({ ...videoForm, category: e.target.value })}
                              placeholder="e.g. Architecture, System Design"
                              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">YouTube or Direct Video URL *</label>
                            <input
                              type="url"
                              required
                              value={videoForm.videoUrl}
                              onChange={e => setVideoForm({ ...videoForm, videoUrl: e.target.value })}
                              placeholder="https://www.youtube.com/watch?v=..."
                              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">Duration (Minutes)</label>
                            <input
                              type="number"
                              min={1}
                              value={videoForm.durationMinutes}
                              onChange={e => setVideoForm({ ...videoForm, durationMinutes: parseInt(e.target.value) || 30 })}
                              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Description / Key Notes</label>
                          <textarea
                            rows={2}
                            value={videoForm.description}
                            onChange={e => setVideoForm({ ...videoForm, description: e.target.value })}
                            placeholder="Briefly describe what this video covers..."
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                          />
                        </div>
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={videoForm.isPreviewAllowed}
                            onChange={e => setVideoForm({ ...videoForm, isPreviewAllowed: e.target.checked })}
                            className="w-3.5 h-3.5 text-blue-600 rounded"
                          />
                          <span className="text-xs font-semibold text-slate-700">Allow Free Preview in Locked Mode</span>
                        </label>
                      </>
                    )}

                    {contentTab === 'notes' && (
                      <>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">Note Title *</label>
                            <input
                              type="text"
                              required
                              value={noteForm.title}
                              onChange={e => setNoteForm({ ...noteForm, title: e.target.value })}
                              placeholder="e.g. Microservices Cheat Sheet & Patterns"
                              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">Topic Category</label>
                            <input
                              type="text"
                              value={noteForm.topic}
                              onChange={e => setNoteForm({ ...noteForm, topic: e.target.value })}
                              placeholder="e.g. Architecture, Security"
                              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">PDF Direct Download URL (optional)</label>
                          <input
                            type="url"
                            value={noteForm.pdfFileUrl}
                            onChange={e => setNoteForm({ ...noteForm, pdfFileUrl: e.target.value })}
                            placeholder="https://.../notes.pdf"
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Written Notes (Markdown Supported) *</label>
                          <textarea
                            rows={4}
                            required
                            value={noteForm.writtenContent}
                            onChange={e => setNoteForm({ ...noteForm, writtenContent: e.target.value })}
                            placeholder="Add study points, key architectural patterns, tips..."
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono"
                          />
                        </div>
                        <div className="flex items-center gap-4">
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={noteForm.allowDownload}
                              onChange={e => setNoteForm({ ...noteForm, allowDownload: e.target.checked })}
                              className="w-3.5 h-3.5 text-blue-600 rounded"
                            />
                            <span className="text-xs font-semibold text-slate-700">Allow Download</span>
                          </label>
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={noteForm.isPreviewAllowed}
                              onChange={e => setNoteForm({ ...noteForm, isPreviewAllowed: e.target.checked })}
                              className="w-3.5 h-3.5 text-blue-600 rounded"
                            />
                            <span className="text-xs font-semibold text-slate-700">Free Preview</span>
                          </label>
                        </div>
                      </>
                    )}

                    {contentTab === 'questions' && (
                      <>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Interview Question *</label>
                          <textarea
                            rows={2}
                            required
                            value={questionForm.questionText}
                            onChange={e => setQuestionForm({ ...questionForm, questionText: e.target.value })}
                            placeholder="e.g. How does ASP.NET Core handle dependency injection lifetime scopes?"
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">Category</label>
                            <select
                              value={questionForm.category}
                              onChange={e => setQuestionForm({ ...questionForm, category: e.target.value })}
                              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                            >
                              <option value="Technical">Technical</option>
                              <option value="HR / Behavioral">HR / Behavioral</option>
                              <option value="System Design">System Design</option>
                              <option value="Live Coding">Live Coding</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">Difficulty</label>
                            <select
                              value={questionForm.difficultyLevel}
                              onChange={e => setQuestionForm({ ...questionForm, difficultyLevel: e.target.value })}
                              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                            >
                              <option value="Easy">Easy</option>
                              <option value="Medium">Medium</option>
                              <option value="Hard">Hard</option>
                            </select>
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Detailed Answer & Explanation *</label>
                          <textarea
                            rows={3}
                            required
                            value={questionForm.answerExplanation}
                            onChange={e => setQuestionForm({ ...questionForm, answerExplanation: e.target.value })}
                            placeholder="Comprehensive answer explanation that the candidate can study..."
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono"
                          />
                        </div>
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={questionForm.isPreviewAllowed}
                            onChange={e => setQuestionForm({ ...questionForm, isPreviewAllowed: e.target.checked })}
                            className="w-3.5 h-3.5 text-blue-600 rounded"
                          />
                          <span className="text-xs font-semibold text-slate-700">Allow Preview in Free/Locked Mode</span>
                        </label>
                      </>
                    )}

                    {contentTab === 'topics' && (
                      <>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Topic Title *</label>
                          <input
                            type="text"
                            required
                            value={topicForm.title}
                            onChange={e => setTopicForm({ ...topicForm, title: e.target.value })}
                            placeholder="e.g. Distributed Caching with Redis"
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Description / Summary *</label>
                          <textarea
                            rows={2}
                            required
                            value={topicForm.description}
                            onChange={e => setTopicForm({ ...topicForm, description: e.target.value })}
                            placeholder="High level overview of what the candidate must master..."
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Key Takeaways</label>
                          <textarea
                            rows={2}
                            value={topicForm.keyTakeaways}
                            onChange={e => setTopicForm({ ...topicForm, keyTakeaways: e.target.value })}
                            placeholder="Bullet points / takeaways..."
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                          />
                        </div>
                      </>
                    )}

                    {contentTab === 'assignments' && (
                      <>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">Assignment Title *</label>
                            <input
                              type="text"
                              required
                              value={assignmentForm.title}
                              onChange={e => setAssignmentForm({ ...assignmentForm, title: e.target.value })}
                              placeholder="e.g. Build an URL Shortener with Rate Limiting"
                              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">Estimated Hours</label>
                            <input
                              type="number"
                              min={1}
                              value={assignmentForm.estimatedHours}
                              onChange={e => setAssignmentForm({ ...assignmentForm, estimatedHours: parseInt(e.target.value) || 2 })}
                              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Problem Statement *</label>
                          <textarea
                            rows={3}
                            required
                            value={assignmentForm.problemStatement}
                            onChange={e => setAssignmentForm({ ...assignmentForm, problemStatement: e.target.value })}
                            placeholder="Detailed requirements for the coding assignment..."
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Starter Code or Hints</label>
                          <textarea
                            rows={2}
                            value={assignmentForm.starterCodeOrHints}
                            onChange={e => setAssignmentForm({ ...assignmentForm, starterCodeOrHints: e.target.value })}
                            placeholder="Optional code snippet or boilerplate hint..."
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono"
                          />
                        </div>
                      </>
                    )}

                    {contentTab === 'resources' && (
                      <>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">Resource Title *</label>
                            <input
                              type="text"
                              required
                              value={resourceForm.title}
                              onChange={e => setResourceForm({ ...resourceForm, title: e.target.value })}
                              placeholder="e.g. Official Microsoft Learn - Minimal APIs"
                              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">Resource Type</label>
                            <input
                              type="text"
                              value={resourceForm.resourceType}
                              onChange={e => setResourceForm({ ...resourceForm, resourceType: e.target.value })}
                              placeholder="e.g. Official Docs, GitHub, Sandbox"
                              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">External Resource URL *</label>
                          <input
                            type="url"
                            required
                            value={resourceForm.url}
                            onChange={e => setResourceForm({ ...resourceForm, url: e.target.value })}
                            placeholder="https://..."
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Description</label>
                          <textarea
                            rows={2}
                            value={resourceForm.description}
                            onChange={e => setResourceForm({ ...resourceForm, description: e.target.value })}
                            placeholder="Briefly describe what this resource covers..."
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                          />
                        </div>
                      </>
                    )}

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsAddingItem(false)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingItem}
                        className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                      >
                        {savingItem ? 'Saving...' : 'Save Item'}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Items List based on tab */}
              <div className="space-y-2">
                {contentTab === 'videos' &&
                  (activePkgForContent.videos && activePkgForContent.videos.length > 0 ? (
                    activePkgForContent.videos.map(v => (
                      <div
                        key={v.id}
                        className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between hover:border-slate-300 transition"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                            <Play className="w-4 h-4 fill-red-600" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-xs text-slate-900">{v.title}</span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600">
                                {v.category}
                              </span>
                              {v.durationMinutes && (
                                <span className="text-[10px] text-slate-400 font-medium">{v.durationMinutes} mins</span>
                              )}
                              {v.isPreviewAllowed && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                                  Free Preview
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-400 line-clamp-1">{v.videoUrl}</span>
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteItem(v.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                          title="Delete video"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-xs text-slate-400">No video tutorials added yet.</div>
                  ))}

                {contentTab === 'notes' &&
                  (activePkgForContent.notes && activePkgForContent.notes.length > 0 ? (
                    activePkgForContent.notes.map(n => (
                      <div
                        key={n.id}
                        className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between hover:border-slate-300 transition"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-xs text-slate-900">{n.title}</span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600">
                                {n.topic}
                              </span>
                              {n.pdfFileUrl && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-purple-50 text-purple-700 font-semibold border border-purple-200">
                                  PDF Attached
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">{n.writtenContent}</p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteItem(n.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                          title="Delete note"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-xs text-slate-400">No study notes added yet.</div>
                  ))}

                {contentTab === 'questions' &&
                  (activePkgForContent.questions && activePkgForContent.questions.length > 0 ? (
                    activePkgForContent.questions.map(q => (
                      <div
                        key={q.id}
                        className="p-3 bg-white border border-slate-200 rounded-xl flex items-start justify-between hover:border-slate-300 transition"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 mt-0.5">
                            <HelpCircle className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-xs text-slate-900">{q.questionText}</span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600">
                                {q.difficultyLevel}
                              </span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-700 font-semibold">
                                {q.category}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 line-clamp-2 mt-1">{q.answerExplanation}</p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteItem(q.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition shrink-0 cursor-pointer"
                          title="Delete question"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-xs text-slate-400">No interview questions added yet.</div>
                  ))}

                {contentTab === 'topics' &&
                  (activePkgForContent.topics && activePkgForContent.topics.length > 0 ? (
                    activePkgForContent.topics.map(t => (
                      <div
                        key={t.id}
                        className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-900">{t.title}</span>
                          </div>
                          <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{t.description}</p>
                        </div>
                        <button
                          onClick={() => handleDeleteItem(t.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-xs text-slate-400">No technical topics added yet.</div>
                  ))}

                {contentTab === 'assignments' &&
                  (activePkgForContent.assignments && activePkgForContent.assignments.length > 0 ? (
                    activePkgForContent.assignments.map(a => (
                      <div
                        key={a.id}
                        className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-900">{a.title}</span>
                            <span className="text-[10px] text-slate-400 font-medium">~{a.estimatedHours} hours</span>
                          </div>
                          <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{a.problemStatement}</p>
                        </div>
                        <button
                          onClick={() => handleDeleteItem(a.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-xs text-slate-400">No practice assignments added yet.</div>
                  ))}

                {contentTab === 'resources' &&
                  (activePkgForContent.resources && activePkgForContent.resources.length > 0 ? (
                    activePkgForContent.resources.map(r => (
                      <div
                        key={r.id}
                        className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-900">{r.title}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600">
                              {r.resourceType}
                            </span>
                          </div>
                          <a
                            href={r.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] text-blue-600 hover:underline flex items-center gap-1 mt-0.5"
                          >
                            <span>{r.url}</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        </div>
                        <button
                          onClick={() => handleDeleteItem(r.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-xs text-slate-400">No external resources added yet.</div>
                  ))}
              </div>
            </div>

            {/* Footer */}
            <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
              <span className="text-xs text-slate-400 font-medium">
                Changes take effect immediately on candidate job details pages.
              </span>
              <button
                onClick={() => setActivePkgForContent(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs cursor-pointer"
              >
                Done Curating
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
