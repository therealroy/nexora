import React, { useState, useEffect } from 'react';
import {
  FolderKanban,
  Plus,
  Trash2,
  Edit,
  Eye,
  Check,
  X,
  Search,
  DollarSign,
  Upload,
  Layers,
  FileCode,
  FileText,
  Presentation,
  CheckCircle2,
  AlertCircle,
  Clock,
  CheckCircle,
  XCircle,
  Settings,
  Wallet,
  ShoppingBag,
  ExternalLink,
  Download,
  Star,
  Sparkles,
  ShieldAlert
} from 'lucide-react';
import { projectsApi } from '../api/projectsApi';
import type {
  ProjectCategory,
  ProjectProduct,
  ProjectOrderAdmin,
  SellerPayout,
  MarketplaceSettings
} from '../types/projects';
import { showSuccessAlert, showErrorAlert, showDeleteConfirm, showToast } from '../utils/sweetAlert';

export const AdminProjectsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'approvals' | 'payouts' | 'settings' | 'categories' | 'orders'>('approvals');
  const [projects, setProjects] = useState<ProjectProduct[]>([]);
  const [categories, setCategories] = useState<ProjectCategory[]>([]);
  const [orders, setOrders] = useState<ProjectOrderAdmin[]>([]);
  const [payouts, setPayouts] = useState<SellerPayout[]>([]);
  const [settings, setSettings] = useState<MarketplaceSettings>({
    commissionPercentage: 10,
    minProjectPrice: 99,
    maxProjectPrice: 50000,
    autoApproveProjects: false,
    adminAlertEmail: 'support@nexora-ai.com'
  });

  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Inspection Modal
  const [inspectingProject, setInspectingProject] = useState<ProjectProduct | null>(null);

  // Status Action Modal (Reject / Request Modifications)
  const [statusActionProject, setStatusActionProject] = useState<ProjectProduct | null>(null);
  const [actionType, setActionType] = useState<'reject' | 'changes'>('reject');
  const [adminFeedback, setAdminFeedback] = useState<string>('');
  const [actionLoading, setActionLoading] = useState<boolean>(false);

  // Payout Process Modal
  const [processingPayout, setProcessingPayout] = useState<SellerPayout | null>(null);
  const [payoutAction, setPayoutAction] = useState<'Processed' | 'Rejected'>('Processed');
  const [payoutNotes, setPayoutNotes] = useState<string>('');
  const [payoutTxnRef, setPayoutTxnRef] = useState<string>('');
  const [payoutSubmitting, setPayoutSubmitting] = useState<boolean>(false);

  // Project Edit/Create Modal
  const [isProjectModalOpen, setIsProjectModalOpen] = useState<boolean>(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [title, setTitle] = useState<string>('');
  const [subtitle, setSubtitle] = useState<string>('');
  const [shortDesc, setShortDesc] = useState<string>('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [priceInInr, setPriceInInr] = useState<number>(499);
  const [originalPriceInInr, setOriginalPriceInInr] = useState<number>(1499);
  const [isFree, setIsFree] = useState<boolean>(false);
  const [badgeText, setBadgeText] = useState<string>('Popular');
  const [thumbnailUrl, setThumbnailUrl] = useState<string>('');
  const [demoVideoUrl, setDemoVideoUrl] = useState<string>('');
  const [livePreviewUrl, setLivePreviewUrl] = useState<string>('');
  const [githubUrl, setGithubUrl] = useState<string>('');
  const [technologies, setTechnologies] = useState<string>('');
  const [overviewDescription, setOverviewDescription] = useState<string>('');
  const [featuresList, setFeaturesList] = useState<string>('');
  const [systemRequirements, setSystemRequirements] = useState<string>('');
  const [deliverablesIncluded, setDeliverablesIncluded] = useState<string>('');
  const [difficultyLevel, setDifficultyLevel] = useState<string>('Intermediate');
  const [sourceCodeUrl, setSourceCodeUrl] = useState<string>('');
  const [reportPdfUrl, setReportPdfUrl] = useState<string>('');

  // Category Modal
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState<boolean>(false);
  const [catName, setCatName] = useState<string>('');
  const [catSlug, setCatSlug] = useState<string>('');
  const [catDesc, setCatDesc] = useState<string>('');
  const [catIcon, setCatIcon] = useState<string>('Folder');

  useEffect(() => {
    loadData();
  }, [activeTab, statusFilter, searchQuery]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [cats, projs, ords, pays, sets] = await Promise.all([
        projectsApi.getCategories(),
        projectsApi.adminGetAllProjects(statusFilter === 'all' ? undefined : statusFilter, searchQuery || undefined),
        projectsApi.adminGetOrders(),
        projectsApi.adminGetPayouts(),
        projectsApi.adminGetSettings(),
      ]);
      setCategories(cats);
      setProjects(projs);
      setOrders(ords);
      setPayouts(pays);
      setSettings(sets);

      if (cats.length > 0 && !categoryId) {
        setCategoryId(cats[0].id);
      }
    } catch (err) {
      console.error('Failed to load admin project marketplace data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveProject = async (proj: ProjectProduct) => {
    try {
      await projectsApi.adminUpdateProjectStatus(proj.id, {
        status: 'Published',
      });
      showToast(`Project "${proj.title}" approved and published live.`, 'success');
      await loadData();
    } catch (err: any) {
      showErrorAlert(err.message || 'Failed to approve project.');
    }
  };

  const handleOpenStatusAction = (proj: ProjectProduct, type: 'reject' | 'changes') => {
    setStatusActionProject(proj);
    setActionType(type);
    setAdminFeedback(type === 'changes' ? 'Please add a valid demo URL and update the installation guide.' : 'Does not meet our marketplace quality criteria.');
  };

  const handleConfirmStatusAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusActionProject) return;

    try {
      setActionLoading(true);
      const newStatus = actionType === 'changes' ? 'Changes Requested' : 'Rejected';
      await projectsApi.adminUpdateProjectStatus(statusActionProject.id, {
        status: newStatus,
        adminFeedback: adminFeedback.trim(),
      });
      showToast(`Project marked as "${newStatus}". Seller has been notified.`, 'success');
      setStatusActionProject(null);
      await loadData();
    } catch (err: any) {
      showErrorAlert(err.message || 'Failed to update status.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleSuspend = async (proj: ProjectProduct) => {
    try {
      const newStatus = proj.isPublished ? 'Suspended' : 'Published';
      await projectsApi.adminUpdateProjectStatus(proj.id, {
        status: newStatus,
      });
      showToast(`Project ${newStatus.toLowerCase()} successfully.`, 'info');
      await loadData();
    } catch (err: any) {
      showErrorAlert(err.message || 'Failed to toggle visibility.');
    }
  };

  const handleProcessPayoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!processingPayout) return;

    try {
      setPayoutSubmitting(true);
      await projectsApi.adminProcessPayout(processingPayout.id, {
        status: payoutAction,
        adminNotes: payoutNotes.trim(),
        transactionReference: payoutTxnRef.trim(),
      });
      showToast(`Payout marked as ${payoutAction}.`, 'success');
      setProcessingPayout(null);
      setPayoutNotes('');
      setPayoutTxnRef('');
      await loadData();
    } catch (err: any) {
      showErrorAlert(err.message || 'Failed to process payout.');
    } finally {
      setPayoutSubmitting(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await projectsApi.adminUpdateSettings(settings);
      showSuccessAlert('Settings Saved', 'Marketplace commission and platform rules updated.');
    } catch (err: any) {
      showErrorAlert(err.message || 'Failed to save settings.');
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;

    try {
      await projectsApi.adminCreateCategory({
        name: catName.trim(),
        slug: catSlug.trim() || undefined,
        description: catDesc.trim(),
        iconName: catIcon,
        displayOrder: categories.length + 1,
        isActive: true,
      });
      showToast('Category created successfully.', 'success');
      setIsCategoryModalOpen(false);
      setCatName('');
      setCatSlug('');
      setCatDesc('');
      await loadData();
    } catch (err: any) {
      showErrorAlert(err.message || 'Failed to save category.');
    }
  };

  const handleDeleteCategory = async (cat: ProjectCategory) => {
    const confirmed = await showDeleteConfirm(`Delete category "${cat.name}"?`);
    if (!confirmed) return;

    try {
      await projectsApi.adminDeleteCategory(cat.id);
      showToast('Category deleted.', 'success');
      await loadData();
    } catch (err: any) {
      showErrorAlert(err.message || 'Failed to delete category.');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Published':
      case 'Approved':
        return <span className="px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800 flex items-center gap-1 w-fit"><CheckCircle className="w-3 h-3" /> Live</span>;
      case 'Pending Review':
      case 'Under Review':
        return <span className="px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase bg-amber-100 text-amber-800 flex items-center gap-1 w-fit"><Clock className="w-3 h-3" /> Pending Review</span>;
      case 'Changes Requested':
        return <span className="px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase bg-rose-100 text-rose-800 flex items-center gap-1 w-fit"><AlertCircle className="w-3 h-3" /> Changes Needed</span>;
      case 'Rejected':
        return <span className="px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase bg-red-100 text-red-800 flex items-center gap-1 w-fit"><XCircle className="w-3 h-3" /> Rejected</span>;
      case 'Suspended':
        return <span className="px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase bg-slate-200 text-slate-700 flex items-center gap-1 w-fit">Suspended</span>;
      default:
        return <span className="px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase bg-slate-100 text-slate-700 w-fit">{status}</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Stats */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <FolderKanban className="w-6 h-6 text-purple-600" />
            <span>Marketplace &amp; Project Management</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Review user submissions, approve codebases, manage developer payouts, and configure platform commissions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsCategoryModalOpen(true)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Category</span>
          </button>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto pb-1 scrollbar-none">
        {[
          { id: 'approvals', label: `Projects & Approvals (${projects.length})`, icon: FolderKanban },
          { id: 'payouts', label: `Developer Payouts (${payouts.filter(p => p.status === 'Pending').length} pending)`, icon: Wallet },
          { id: 'settings', label: 'Marketplace Settings', icon: Settings },
          { id: 'categories', label: `Categories (${categories.length})`, icon: Layers },
          { id: 'orders', label: `Sales & Transactions (${orders.length})`, icon: ShoppingBag },
        ].map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: PROJECTS & APPROVAL WORKFLOW */}
      {activeTab === 'approvals' && (
        <div className="space-y-4">
          {/* Filter Sub-bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-500">Status Filter:</span>
              {['all', 'Pending Review', 'Changes Requested', 'Published', 'Suspended', 'Rejected'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    statusFilter === st
                      ? 'bg-purple-50 text-purple-700 border border-purple-200'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {st === 'all' ? 'All Submissions' : st}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search project or seller..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600"
              />
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            {loading ? (
              <div className="py-20 text-center">
                <div className="w-8 h-8 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                <p className="text-xs text-slate-500">Loading submissions...</p>
              </div>
            ) : projects.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <FolderKanban className="w-12 h-12 text-slate-300 mx-auto" />
                <h4 className="text-sm font-bold text-slate-800">No Projects Found</h4>
                <p className="text-xs text-slate-500">No project submissions match the current status filter.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold uppercase text-[10px] tracking-wider border-b border-slate-100">
                    <tr>
                      <th className="px-5 py-3.5">Project Info</th>
                      <th className="px-4 py-3.5">Seller</th>
                      <th className="px-4 py-3.5">Price (INR)</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-4 py-3.5">Metrics</th>
                      <th className="px-5 py-3.5 text-right">Approval Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {projects.map((proj) => (
                      <tr key={proj.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <img src={proj.thumbnailUrl} alt="" className="w-12 h-8 rounded-lg object-cover bg-slate-100" />
                            <div className="max-w-xs">
                              <p className="font-bold text-slate-900 line-clamp-1">{proj.title}</p>
                              <span className="text-[10px] text-purple-600 font-semibold">{proj.categoryName}</span>
                              <span className="text-[10px] text-slate-400 block line-clamp-1">{proj.technologies}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <p className="font-bold text-slate-900">{proj.sellerName}</p>
                          <span className="text-[10px] text-slate-400">{proj.sellerEmail || 'N/A'}</span>
                        </td>
                        <td className="px-4 py-4 font-bold text-slate-900">
                          {proj.isFree ? <span className="text-emerald-600">FREE</span> : `₹${proj.priceInInr}`}
                        </td>
                        <td className="px-4 py-4">
                          {getStatusBadge(proj.status)}
                          {proj.adminFeedback && (
                            <p className="text-[10px] text-rose-600 mt-1 max-w-xs font-semibold">
                              Notes: {proj.adminFeedback}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <span className="font-bold text-blue-600">{proj.purchaseCount} sales</span>
                          <span className="text-[10px] text-slate-400 block">{proj.viewCount} views</span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Inspect Details */}
                            <button
                              onClick={() => setInspectingProject(proj)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-bold transition flex items-center gap-1"
                              title="Inspect Project"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Inspect</span>
                            </button>

                            {/* Approve */}
                            {proj.status !== 'Published' && (
                              <button
                                onClick={() => handleApproveProject(proj)}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-bold transition flex items-center gap-1 shadow-2xs"
                                title="Approve & Publish"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Approve</span>
                              </button>
                            )}

                            {/* Request Changes */}
                            <button
                              onClick={() => handleOpenStatusAction(proj, 'changes')}
                              className="px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 text-xs font-bold transition flex items-center gap-1"
                              title="Request Changes"
                            >
                              <AlertCircle className="w-3.5 h-3.5" />
                              <span>Changes</span>
                            </button>

                            {/* Reject */}
                            <button
                              onClick={() => handleOpenStatusAction(proj, 'reject')}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200 text-xs font-bold transition flex items-center gap-1"
                              title="Reject Submission"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>

                            {/* Suspend / Unsuspend */}
                            <button
                              onClick={() => handleToggleSuspend(proj)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                              title={proj.isPublished ? 'Suspend Project' : 'Re-publish Project'}
                            >
                              <ShieldAlert className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: DEVELOPER PAYOUTS */}
      {activeTab === 'payouts' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Developer Payout Requests</h3>
              <p className="text-xs text-slate-500">Review withdrawal requests, transfer funds, and mark as processed.</p>
            </div>
            <span className="text-xs text-purple-600 font-bold">{payouts.length} total payout requests</span>
          </div>

          {payouts.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs">No withdrawal requests found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold uppercase text-[10px] tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="px-5 py-3.5">Developer / Seller</th>
                    <th className="px-4 py-3.5">Withdrawal Amount</th>
                    <th className="px-4 py-3.5">Method &amp; Account Details</th>
                    <th className="px-4 py-3.5">Requested Date</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {payouts.map((pay) => (
                    <tr key={pay.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-4 font-bold text-slate-900">{pay.sellerName}</td>
                      <td className="px-4 py-4 font-black text-emerald-600 text-sm">₹{pay.amount.toFixed(2)}</td>
                      <td className="px-4 py-4">
                        <span className="font-bold text-slate-800 block">{pay.payoutMethod}</span>
                        <span className="text-slate-500 font-mono text-[11px]">{pay.accountDetails}</span>
                      </td>
                      <td className="px-4 py-4 text-slate-500">{new Date(pay.requestedAt).toLocaleDateString()}</td>
                      <td className="px-4 py-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          pay.status === 'Processed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : pay.status === 'Rejected'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {pay.status}
                        </span>
                        {pay.transactionReference && (
                          <span className="text-[10px] text-slate-400 block font-mono">Ref: {pay.transactionReference}</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        {pay.status === 'Pending' && (
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => {
                                setProcessingPayout(pay);
                                setPayoutAction('Processed');
                              }}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition"
                            >
                              Process
                            </button>
                            <button
                              onClick={() => {
                                setProcessingPayout(pay);
                                setPayoutAction('Rejected');
                              }}
                              className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-800 border border-rose-200 text-xs font-bold hover:bg-rose-100 transition"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MARKETPLACE SETTINGS */}
      {activeTab === 'settings' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 sm:p-8 max-w-2xl space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="font-bold text-slate-900 text-base">Marketplace Commission &amp; Platform Controls</h3>
            <p className="text-xs text-slate-500">Configure global marketplace commission percentages and project price rules.</p>
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                Marketplace Platform Commission (%)
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  max="50"
                  step="0.5"
                  required
                  value={settings.commissionPercentage}
                  onChange={(e) => setSettings({ ...settings, commissionPercentage: Number(e.target.value) })}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                E.g. 10% commission means the platform takes 10% and the seller receives 90% of every sale.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                  Minimum Project Price (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={settings.minProjectPrice}
                  onChange={(e) => setSettings({ ...settings, minProjectPrice: Number(e.target.value) })}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                  Maximum Project Price (₹)
                </label>
                <input
                  type="number"
                  min="100"
                  required
                  value={settings.maxProjectPrice}
                  onChange={(e) => setSettings({ ...settings, maxProjectPrice: Number(e.target.value) })}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900"
                />
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-900">Auto-Approve Project Submissions</p>
                <p className="text-[11px] text-slate-500">When enabled, newly submitted projects go live immediately without admin queue.</p>
              </div>
              <input
                type="checkbox"
                checked={settings.autoApproveProjects}
                onChange={(e) => setSettings({ ...settings, autoApproveProjects: e.target.checked })}
                className="w-4 h-4 text-purple-600 rounded"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition shadow-xs"
              >
                Save Settings
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 4: CATEGORIES MANAGEMENT */}
      {activeTab === 'categories' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm">Marketplace Project Categories</h3>
            <button
              onClick={() => setIsCategoryModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-700 transition flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Category
            </button>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {categories.map((c) => (
              <div key={c.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition">
                <div>
                  <p className="font-bold text-slate-900">{c.name}</p>
                  <span className="text-[11px] text-slate-400 font-mono">slug: {c.slug} &bull; {c.projectCount} projects</span>
                </div>
                <button
                  onClick={() => handleDeleteCategory(c)}
                  className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: SALES & ORDER TRANSACTIONS */}
      {activeTab === 'orders' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Customer Orders &amp; Revenue Splits</h3>
              <p className="text-xs text-slate-500">Every purchase transaction, fee deduction, and net developer payout.</p>
            </div>
            <span className="text-xs text-slate-600 font-bold">{orders.length} total orders</span>
          </div>

          {orders.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs">No orders recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold uppercase text-[10px] tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="px-5 py-3.5">Order ID &amp; Date</th>
                    <th className="px-4 py-3.5">Buyer</th>
                    <th className="px-4 py-3.5">Project</th>
                    <th className="px-4 py-3.5">Amount Paid</th>
                    <th className="px-4 py-3.5">Platform Fee</th>
                    <th className="px-5 py-3.5 text-right">Seller Payout</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {orders.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-4">
                        <span className="font-mono font-bold text-slate-900 block">{o.paymentOrderId}</span>
                        <span className="text-[10px] text-slate-400">{new Date(o.purchasedAt).toLocaleString()}</span>
                      </td>
                      <td className="px-4 py-4 text-slate-800">{o.userEmail}</td>
                      <td className="px-4 py-4 font-bold text-slate-900">{o.projectTitle}</td>
                      <td className="px-4 py-4 font-black text-slate-900">₹{o.amountPaid.toFixed(2)}</td>
                      <td className="px-4 py-4 font-bold text-purple-600">₹{o.platformFee.toFixed(2)}</td>
                      <td className="px-5 py-4 font-black text-emerald-600 text-right">₹{o.sellerAmount.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* INSPECT PROJECT DETAILS MODAL */}
      {inspectingProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden my-8 p-6 space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold text-purple-600 uppercase">{inspectingProject.categoryName}</span>
                <h3 className="font-bold text-slate-900 text-base">{inspectingProject.title}</h3>
                <span className="text-xs text-slate-500">by {inspectingProject.sellerName} ({inspectingProject.sellerEmail || 'N/A'})</span>
              </div>
              <button onClick={() => setInspectingProject(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1 text-xs text-slate-700">
              {/* Screenshots preview */}
              {inspectingProject.screenshots.length > 0 && (
                <div>
                  <span className="font-bold uppercase text-slate-500 block mb-2">Uploaded Screenshots</span>
                  <div className="grid grid-cols-3 gap-2">
                    {inspectingProject.screenshots.map((s, idx) => (
                      <a key={idx} href={s} target="_blank" rel="noopener noreferrer" className="aspect-video rounded-xl overflow-hidden border border-slate-200 block">
                        <img src={s} alt="" className="w-full h-full object-cover" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Technologies */}
              <div>
                <span className="font-bold uppercase text-slate-500 block mb-1">Tech Stack</span>
                <p className="p-2.5 bg-slate-50 rounded-xl font-mono">{inspectingProject.technologies}</p>
              </div>

              {/* Overview */}
              <div>
                <span className="font-bold uppercase text-slate-500 block mb-1">Overview Description</span>
                <p className="p-3 bg-slate-50 rounded-xl whitespace-pre-line leading-relaxed">{inspectingProject.overviewDescription}</p>
              </div>

              {/* Files Verification */}
              <div>
                <span className="font-bold uppercase text-slate-500 block mb-1">Uploaded Deliverables</span>
                <div className="space-y-1.5">
                  <div className="p-2.5 bg-slate-50 rounded-xl flex items-center justify-between">
                    <span>Source Code ZIP:</span>
                    {inspectingProject.zipFileUrl ? (
                      <a href={inspectingProject.zipFileUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 font-bold hover:underline flex items-center gap-1">
                        <Download className="w-3.5 h-3.5" /> Download ZIP
                      </a>
                    ) : (
                      <span className="text-slate-400">No ZIP provided</span>
                    )}
                  </div>
                  {inspectingProject.documentationUrl && (
                    <div className="p-2.5 bg-slate-50 rounded-xl flex items-center justify-between">
                      <span>Documentation PDF:</span>
                      <a href={inspectingProject.documentationUrl} target="_blank" rel="noopener noreferrer" className="text-emerald-600 font-bold hover:underline flex items-center gap-1">
                        <Download className="w-3.5 h-3.5" /> PDF
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900">Price: ₹{inspectingProject.priceInInr}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setInspectingProject(null)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl text-xs"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleApproveProject(inspectingProject);
                    setInspectingProject(null);
                  }}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" /> Approve &amp; Publish
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STATUS ACTION MODAL: REJECT OR REQUEST MODIFICATIONS */}
      {statusActionProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">
                {actionType === 'changes' ? '✏️ Request Modifications' : '⚠️ Reject Submission'}
              </h3>
              <button onClick={() => setStatusActionProject(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmStatusAction} className="space-y-4">
              <p className="text-xs text-slate-600">
                Enter feedback for developer <strong className="text-slate-900">{statusActionProject.sellerName}</strong> regarding "{statusActionProject.title}":
              </p>

              <div>
                <textarea
                  rows={4}
                  required
                  value={adminFeedback}
                  onChange={(e) => setAdminFeedback(e.target.value)}
                  placeholder="Specify what changes are required before this project can be published..."
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStatusActionProject(null)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className={`px-5 py-2.5 rounded-xl text-xs font-bold text-white shadow-xs disabled:opacity-50 ${
                    actionType === 'changes' ? 'bg-amber-600 hover:bg-amber-700' : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {actionLoading ? 'Saving...' : actionType === 'changes' ? 'Send Changes Request' : 'Reject Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PROCESS PAYOUT MODAL */}
      {processingPayout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">Process Developer Withdrawal</h3>
              <button onClick={() => setProcessingPayout(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleProcessPayoutSubmit} className="space-y-4">
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Developer:</span>
                  <span className="font-bold text-slate-800">{processingPayout.sellerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Amount:</span>
                  <span className="font-black text-emerald-600">₹{processingPayout.amount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Method:</span>
                  <span className="font-bold text-slate-800">{processingPayout.payoutMethod}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Account:</span>
                  <span className="font-mono font-bold text-slate-800">{processingPayout.accountDetails}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Transaction Reference / UTR</label>
                <input
                  type="text"
                  required={payoutAction === 'Processed'}
                  value={payoutTxnRef}
                  onChange={(e) => setPayoutTxnRef(e.target.value)}
                  placeholder="e.g. UPI Ref 38291823901 or NEFT Txn ID"
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Admin Notes (Optional)</label>
                <input
                  type="text"
                  value={payoutNotes}
                  onChange={(e) => setPayoutNotes(e.target.value)}
                  placeholder="e.g. Transferred via HDFC Current Account"
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setProcessingPayout(null)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={payoutSubmitting}
                  className={`px-5 py-2.5 rounded-xl text-xs font-bold text-white shadow-xs disabled:opacity-50 ${
                    payoutAction === 'Processed' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {payoutSubmitting ? 'Saving...' : `Confirm ${payoutAction}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE CATEGORY MODAL */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">Add Project Category</h3>
              <button onClick={() => setIsCategoryModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Category Name</label>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g. AI & Machine Learning"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Description (Optional)</label>
                <input
                  type="text"
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="e.g. Neural networks, LLMs, computer vision software"
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow-xs"
                >
                  Create Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
