import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  Search,
  Download,
  CheckCircle2,
  Lock,
  Star,
  BookOpen,
  GraduationCap,
  Code2,
  Award,
  Layers,
  ArrowRight,
  Check,
  PlayCircle,
  Plus,
  DollarSign,
  TrendingUp,
  Wallet,
  Clock,
  AlertCircle,
  CheckCircle,
  XCircle,
  Edit,
  ExternalLink,
  FileCode,
  FileText,
  Filter,
  Eye,
  ShoppingBag
} from 'lucide-react';
import {
  AllCategoriesLogo,
  SchoolScienceLogo,
  CollegeUniversityLogo,
  EngineeringTechLogo,
  FinalYearAwardLogo,
  DefaultCategoryLogo,
} from '../components/common/Icons';
import { projectsApi } from '../api/projectsApi';
import type {
  ProjectCategory,
  ProjectProduct,
  SellerDashboard,
  SellerPayout
} from '../types/projects';
import { useAuth } from '../auth/AuthContext';
import { SellProjectModal } from '../components/projects/SellProjectModal';
import { showSuccessAlert, showErrorAlert } from '../utils/sweetAlert';

export const ProjectsPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Navigation & Tabs
  const [activeTab, setActiveTab] = useState<'all' | 'my-purchases' | 'seller'>('all');
  const [categories, setCategories] = useState<ProjectCategory[]>([]);
  const [projects, setProjects] = useState<ProjectProduct[]>([]);
  const [myPurchases, setMyPurchases] = useState<ProjectProduct[]>([]);
  const [sellerDashboard, setSellerDashboard] = useState<SellerDashboard | null>(null);

  // Filters & Search
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [techFilter, setTechFilter] = useState<string>('all');
  const [priceFilter, setPriceFilter] = useState<'all' | 'free' | 'under500' | '500-1500' | 'above1500'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'popular' | 'price-asc' | 'price-desc'>('popular');

  const [loading, setLoading] = useState<boolean>(true);
  const [purchasingId, setPurchasingId] = useState<string | null>(null);
  const [purchaseSuccess, setPurchaseSuccess] = useState<string | null>(null);

  // Modals
  const [isSellModalOpen, setIsSellModalOpen] = useState<boolean>(false);
  const [editingProject, setEditingProject] = useState<ProjectProduct | null>(null);

  // Payout Request Modal
  const [isPayoutModalOpen, setIsPayoutModalOpen] = useState<boolean>(false);
  const [payoutAmount, setPayoutAmount] = useState<number>(500);
  const [payoutMethod, setPayoutMethod] = useState<string>('UPI');
  const [accountDetails, setAccountDetails] = useState<string>('');
  const [requestingPayout, setRequestingPayout] = useState<boolean>(false);

  // Review Modal
  const [reviewModalProject, setReviewModalProject] = useState<ProjectProduct | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewText, setReviewText] = useState<string>('');
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);

  useEffect(() => {
    loadData();
  }, [selectedCategory, searchQuery, activeTab]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [cats, projs] = await Promise.all([
        projectsApi.getCategories(),
        projectsApi.getProjects({
          categoryId: selectedCategory === 'all' ? undefined : selectedCategory,
          search: searchQuery || undefined,
        }),
      ]);
      setCategories(cats);
      setProjects(projs);

      if (user && activeTab === 'my-purchases') {
        const purchased = await projectsApi.getMyPurchasedProjects();
        setMyPurchases(purchased);
      }

      if (user && activeTab === 'seller') {
        const sellerData = await projectsApi.getSellerDashboard();
        setSellerDashboard(sellerData);
      }
    } catch (err) {
      console.error('Failed to load project marketplace data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickUnlock = async (proj: ProjectProduct) => {
    if (!user) {
      navigate('/login');
      return;
    }

    try {
      setPurchasingId(proj.id);
      const order = await projectsApi.createOrder(proj.id);

      if (order.isFreeAccessGranted) {
        setPurchaseSuccess(`Access granted! You can now download files for "${proj.title}".`);
        await loadData();
        return;
      }

      // Simulate payment gateway completion
      const verify = await projectsApi.verifyPayment(proj.id, order.orderId, order.paymentSessionId);
      if (verify.success) {
        setPurchaseSuccess(`Congratulations! You unlocked full access to "${proj.title}".`);
        await loadData();
      }
    } catch (err: any) {
      showErrorAlert(err.message || 'Payment initiation failed.');
    } finally {
      setPurchasingId(null);
    }
  };

  const handleOpenSellModal = (projToEdit?: ProjectProduct) => {
    if (!user) {
      navigate('/login');
      return;
    }
    setEditingProject(projToEdit || null);
    setIsSellModalOpen(true);
  };

  const handlePayoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountDetails.trim()) {
      showErrorAlert('Please provide your UPI ID or Bank account details.');
      return;
    }
    if (payoutAmount < 500) {
      showErrorAlert('Minimum payout request is ₹500.');
      return;
    }

    try {
      setRequestingPayout(true);
      await projectsApi.requestPayout({
        amount: payoutAmount,
        payoutMethod,
        accountDetails: accountDetails.trim(),
      });
      await showSuccessAlert('Payout Requested!', 'Your payout request was submitted. The admin team will verify and transfer the funds.');
      setIsPayoutModalOpen(false);
      setAccountDetails('');
      if (user) {
        const sellerData = await projectsApi.getSellerDashboard();
        setSellerDashboard(sellerData);
      }
    } catch (err: any) {
      showErrorAlert(err.message || 'Failed to submit payout request.');
    } finally {
      setRequestingPayout(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewModalProject) return;
    if (!reviewText.trim()) {
      showErrorAlert('Please write a brief feedback comment.');
      return;
    }

    try {
      setSubmittingReview(true);
      await projectsApi.submitReview(reviewModalProject.id, {
        rating: reviewRating,
        reviewText: reviewText.trim(),
      });
      await showSuccessAlert('Review Submitted!', 'Thank you for your rating and review.');
      setReviewModalProject(null);
      setReviewText('');
      await loadData();
    } catch (err: any) {
      showErrorAlert(err.message || 'Failed to submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const getCategoryIcon = (iconName: string, categoryName: string = '', slug: string = '') => {
    const key = `${iconName || ''} ${categoryName || ''} ${slug || ''}`.toLowerCase();
    if (key.includes('school') || key.includes('science') || key.includes('bookopen')) {
      return <SchoolScienceLogo className="w-5 h-5 shrink-0" />;
    }
    if (key.includes('college') || key.includes('university') || key.includes('graduationcap')) {
      return <CollegeUniversityLogo className="w-5 h-5 shrink-0" />;
    }
    if (key.includes('engineer') || key.includes('mca') || key.includes('bca') || key.includes('b.tech') || key.includes('code2')) {
      return <EngineeringTechLogo className="w-5 h-5 shrink-0" />;
    }
    if (key.includes('final') || key.includes('award') || key.includes('year')) {
      return <FinalYearAwardLogo className="w-5 h-5 shrink-0" />;
    }
    return <DefaultCategoryLogo className="w-5 h-5 shrink-0" />;
  };

  // Filter & Sort Projects
  const filteredProjects = projects.filter((p) => {
    if (techFilter !== 'all') {
      if (!p.technologies.toLowerCase().includes(techFilter.toLowerCase())) return false;
    }
    if (priceFilter === 'free' && !p.isFree && p.priceInInr > 0) return false;
    if (priceFilter === 'under500' && (p.isFree || p.priceInInr >= 500)) return false;
    if (priceFilter === '500-1500' && (p.priceInInr < 500 || p.priceInInr > 1500)) return false;
    if (priceFilter === 'above1500' && p.priceInInr <= 1500) return false;
    return true;
  }).sort((a, b) => {
    if (sortBy === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    if (sortBy === 'popular') return b.purchaseCount - a.purchaseCount;
    if (sortBy === 'price-asc') return a.priceInInr - b.priceInInr;
    if (sortBy === 'price-desc') return b.priceInInr - a.priceInInr;
    return 0;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Published':
      case 'Approved':
        return <span className="px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800 flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Live</span>;
      case 'Pending Review':
      case 'Under Review':
        return <span className="px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase bg-amber-100 text-amber-800 flex items-center gap-1"><Clock className="w-3 h-3" /> In Review</span>;
      case 'Changes Requested':
        return <span className="px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase bg-rose-100 text-rose-800 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> Changes Needed</span>;
      case 'Rejected':
        return <span className="px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase bg-red-100 text-red-800 flex items-center gap-1"><XCircle className="w-3 h-3" /> Rejected</span>;
      default:
        return <span className="px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase bg-slate-100 text-slate-700">{status}</span>;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 pb-8 space-y-5">
      {purchaseSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <p className="text-sm font-semibold">{purchaseSuccess}</p>
          </div>
          <button
            onClick={() => setPurchaseSuccess(null)}
            className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Tab Navigation & Top Actions */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-b border-slate-200 pb-3">
        {/* Navigation Tabs */}
        <div className="flex items-center p-1.5 bg-slate-100 rounded-2xl w-fit shrink-0">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShoppingBag className="w-4 h-4 text-blue-600" />
            <span>Browse Marketplace ({filteredProjects.length})</span>
          </button>
          <button
            onClick={() => {
              if (!user) {
                navigate('/login');
                return;
              }
              setActiveTab('my-purchases');
            }}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'my-purchases'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>My Purchased Projects</span>
          </button>
          <button
            onClick={() => {
              if (!user) {
                navigate('/login');
                return;
              }
              setActiveTab('seller');
            }}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'seller'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TrendingUp className="w-4 h-4 text-purple-600" />
            <span>My Projects &amp; Earnings</span>
          </button>
        </div>

        {/* Search Bar + Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {activeTab === 'all' && (
            <div className="relative flex-1 sm:w-64 min-w-[200px]">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search projects, React, Python..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 shadow-xs"
              />
            </div>
          )}

          <button
            onClick={() => handleOpenSellModal()}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Sell Your Project</span>
          </button>

          <button
            onClick={() => {
              if (!user) {
                navigate('/login');
                return;
              }
              setActiveTab('seller');
            }}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200 flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0"
          >
            <Wallet className="w-4 h-4 text-slate-600" />
            <span>Seller Dashboard</span>
          </button>
        </div>
      </div>

      {/* TAB 1: BROWSE MARKETPLACE */}
      {activeTab === 'all' && (
        <div className="space-y-6">
          {/* Category Filter Pills */}
          <div className="flex items-center gap-2.5 overflow-x-auto pb-2 scrollbar-none">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-2 border shadow-xs cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-blue-600 text-white border-blue-600 shadow-blue-500/20 ring-2 ring-blue-600/20'
                  : 'bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 border-slate-200'
              }`}
            >
              <AllCategoriesLogo className="w-5 h-5 shrink-0" />
              <span>All Categories</span>
            </button>
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-2 border shadow-xs cursor-pointer ${
                    isSelected
                      ? 'bg-blue-600 text-white border-blue-600 shadow-blue-500/20 ring-2 ring-blue-600/20'
                      : 'bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 border-slate-200'
                  }`}
                >
                  {getCategoryIcon(cat.iconName, cat.name, cat.slug)}
                  <span>{cat.name}</span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full transition-colors ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {cat.projectCount}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Quick Sub-filters: Tech, Price, Sorting */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                <Filter className="w-3.5 h-3.5" />
                <span>Filters:</span>
              </div>

              {/* Tech Filter */}
              <select
                value={techFilter}
                onChange={(e) => setTechFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 bg-slate-50 focus:bg-white focus:outline-none"
              >
                <option value="all">All Technologies</option>
                <option value="React">React / Next.js</option>
                <option value="Python">Python / Django / FastAPI</option>
                <option value="Node">Node.js / Express</option>
                <option value=".NET">.NET / ASP.NET Core</option>
                <option value="AI">AI / Machine Learning</option>
                <option value="Flutter">Flutter / Mobile</option>
              </select>

              {/* Price Range Filter */}
              <select
                value={priceFilter}
                onChange={(e) => setPriceFilter(e.target.value as any)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 bg-slate-50 focus:bg-white focus:outline-none"
              >
                <option value="all">All Prices</option>
                <option value="free">Free Only</option>
                <option value="under500">Under ₹500</option>
                <option value="500-1500">₹500 - ₹1,500</option>
                <option value="above1500">Above ₹1,500</option>
              </select>
            </div>

            {/* Sorting */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-medium">Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 bg-slate-50 focus:bg-white focus:outline-none"
              >
                <option value="popular">Most Popular</option>
                <option value="newest">Newest First</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Projects Catalog Grid */}
          {loading ? (
            <div className="py-20 text-center space-y-3">
              <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-slate-500 font-medium">Loading project catalog...</p>
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-white border border-slate-200 space-y-3 shadow-xs">
              <FolderKanban className="w-12 h-12 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-800">No Projects Found</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No published projects match your search and filter criteria. Try clearing some filters.
              </p>
              <button
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                  setTechFilter('all');
                  setPriceFilter('all');
                }}
                className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProjects.map((proj) => (
                <div
                  key={proj.id}
                  className="bg-white rounded-3xl border border-slate-200 shadow-xs hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col group"
                >
                  {/* Thumbnail Banner */}
                  <div className="relative aspect-video w-full bg-slate-100 overflow-hidden">
                    <img
                      src={proj.thumbnailUrl}
                      alt={proj.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      {proj.badgeText && (
                        <span className="px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wide bg-blue-600 text-white shadow-xs">
                          {proj.badgeText}
                        </span>
                      )}
                      {proj.discountPercentage > 0 && (
                        <span className="px-2 py-1 rounded-lg text-[10px] font-black uppercase bg-rose-600 text-white shadow-xs">
                          {proj.discountPercentage}% OFF
                        </span>
                      )}
                    </div>
                    {proj.hasPurchased && (
                      <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-emerald-500 text-white flex items-center gap-1 shadow-xs">
                        <Check className="w-3 h-3" /> Unlocked
                      </div>
                    )}
                    <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-900/80 text-white backdrop-blur-xs flex items-center gap-1">
                      <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                      <span>{proj.rating.toFixed(1)}</span>
                      <span className="text-slate-300">({proj.reviewCount || proj.purchaseCount})</span>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-bold text-blue-600 uppercase tracking-wide">
                        <span>{proj.categoryName}</span>
                        <span className="text-[10px] text-slate-400 font-medium lowercase">by {proj.sellerName}</span>
                      </div>
                      <Link to={`/projects/${proj.slug || proj.id}`}>
                        <h3 className="font-bold text-slate-900 text-sm line-clamp-2 leading-snug group-hover:text-blue-600 transition-colors">
                          {proj.title}
                        </h3>
                      </Link>
                      <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                        {proj.shortDescription || proj.subtitle}
                      </p>

                      {/* Tech Pills */}
                      <div className="pt-2 flex flex-wrap gap-1.5">
                        {proj.technologies.split(',').slice(0, 3).map((t, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-medium"
                          >
                            {t.trim()}
                          </span>
                        ))}
                        {proj.technologies.split(',').length > 3 && (
                          <span className="px-1.5 py-0.5 text-[10px] text-slate-400 font-semibold">
                            +{proj.technologies.split(',').length - 3}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Pricing & CTA */}
                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                      <div>
                        {proj.isFree ? (
                          <div className="text-emerald-600 font-black text-base">FREE</div>
                        ) : (
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-base font-extrabold text-slate-900">₹{proj.priceInInr}</span>
                            {proj.originalPriceInInr && proj.originalPriceInInr > proj.priceInInr && (
                              <span className="text-xs text-slate-400 line-through">₹{proj.originalPriceInInr}</span>
                            )}
                          </div>
                        )}
                        <span className="text-[10px] text-slate-400 block">{proj.licenseType}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link
                          to={`/projects/${proj.slug || proj.id}`}
                          className="px-3 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Details</span>
                        </Link>
                        {proj.hasPurchased ? (
                          <Link
                            to={`/projects/${proj.slug || proj.id}`}
                            className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition flex items-center gap-1 shadow-xs"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Files</span>
                          </Link>
                        ) : (
                          <button
                            onClick={() => handleQuickUnlock(proj)}
                            disabled={purchasingId === proj.id}
                            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold transition flex items-center gap-1 shadow-xs disabled:opacity-50 cursor-pointer"
                          >
                            <span>{purchasingId === proj.id ? 'Processing...' : 'Buy Now'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MY PURCHASED PROJECTS */}
      {activeTab === 'my-purchases' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Your Owned Projects &amp; Deliverables</h2>
            <span className="text-xs text-slate-500 font-medium">{myPurchases.length} total purchased</span>
          </div>

          {loading ? (
            <div className="py-20 text-center space-y-3">
              <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-slate-500 font-medium">Loading your purchased projects...</p>
            </div>
          ) : myPurchases.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-white border border-slate-200 space-y-3 shadow-xs">
              <Download className="w-12 h-12 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-800">No Purchased Projects Yet</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                You have not unlocked any projects. Browse our marketplace of ready-made software and unlock source codes instantly.
              </p>
              <button
                onClick={() => setActiveTab('all')}
                className="mt-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition"
              >
                Browse Projects
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {myPurchases.map((proj) => (
                <div key={proj.id} className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="aspect-video w-full rounded-2xl overflow-hidden bg-slate-100 relative">
                      <img src={proj.thumbnailUrl} alt={proj.title} className="w-full h-full object-cover" />
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-emerald-500 text-white flex items-center gap-1 shadow-xs">
                        <Check className="w-3 h-3" /> Licensed
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-blue-600 uppercase">{proj.categoryName}</span>
                      <h3 className="font-bold text-slate-900 text-sm mt-0.5 line-clamp-1">{proj.title}</h3>
                      <p className="text-xs text-slate-500 line-clamp-2 mt-1">{proj.shortDescription}</p>
                    </div>

                    {/* Deliverables Download Links */}
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-2 text-xs">
                      <div className="flex items-center justify-between text-slate-700 font-semibold">
                        <span className="flex items-center gap-1.5">
                          <FileCode className="w-4 h-4 text-blue-600" />
                          <span>Source Code ZIP:</span>
                        </span>
                        {proj.zipFileUrl ? (
                          <a
                            href={proj.zipFileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 font-bold hover:underline flex items-center gap-1"
                          >
                            <Download className="w-3.5 h-3.5" /> Download
                          </a>
                        ) : (
                          <span className="text-slate-400">Available in Details</span>
                        )}
                      </div>

                      {proj.documentationUrl && (
                        <div className="flex items-center justify-between text-slate-700 font-semibold">
                          <span className="flex items-center gap-1.5">
                            <FileText className="w-4 h-4 text-emerald-600" />
                            <span>Report (PDF):</span>
                          </span>
                          <a
                            href={proj.documentationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-600 font-bold hover:underline flex items-center gap-1"
                          >
                            <Download className="w-3.5 h-3.5" /> PDF
                          </a>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      onClick={() => {
                        setReviewModalProject(proj);
                        setReviewRating(5);
                        setReviewText('');
                      }}
                      className="px-3.5 py-2 rounded-xl bg-amber-50 text-amber-800 hover:bg-amber-100 text-xs font-bold transition flex items-center gap-1 border border-amber-200"
                    >
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      <span>Review</span>
                    </button>
                    <Link
                      to={`/projects/${proj.slug || proj.id}`}
                      className="px-4 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 text-xs font-bold transition flex items-center gap-1 shadow-xs"
                    >
                      <span>Open Project Hub</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SELLER DASHBOARD & EARNINGS */}
      {activeTab === 'seller' && (
        <div className="space-y-8">
          {/* Metrics Overview Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase">Total Submitted</span>
              <p className="text-xl font-extrabold text-slate-900">{sellerDashboard?.totalProjectsSubmitted ?? 0}</p>
            </div>
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase">Live Published</span>
              <p className="text-xl font-extrabold text-emerald-600">{sellerDashboard?.approvedProjectsCount ?? 0}</p>
            </div>
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase">Under Review</span>
              <p className="text-xl font-extrabold text-amber-600">{sellerDashboard?.pendingProjectsCount ?? 0}</p>
            </div>
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase">Total Sales</span>
              <p className="text-xl font-extrabold text-blue-600">{sellerDashboard?.totalSalesCount ?? 0}</p>
            </div>
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase">Net Earnings (90%)</span>
              <p className="text-xl font-extrabold text-purple-600">₹{sellerDashboard?.netEarnings.toFixed(0) ?? 0}</p>
            </div>
            <div className="p-4 bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-2xl shadow-sm space-y-1">
              <span className="text-[11px] font-bold text-emerald-100 uppercase">Wallet Balance</span>
              <p className="text-xl font-black">₹{sellerDashboard?.availableBalance.toFixed(0) ?? 0}</p>
            </div>
          </div>

          {/* Wallet Actions Banner */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-purple-50 rounded-2xl border border-purple-100">
                <Wallet className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">Developer Wallet &amp; Payouts</h3>
                <p className="text-xs text-slate-500">
                  Available Balance: <strong className="text-emerald-600">₹{sellerDashboard?.availableBalance.toFixed(2) ?? '0.00'}</strong> • Pending Withdrawal: ₹{sellerDashboard?.pendingPayoutAmount.toFixed(2) ?? '0.00'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => handleOpenSellModal()}
                className="px-4 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Submit New Project</span>
              </button>
              <button
                onClick={() => {
                  setPayoutAmount(Math.min(500, sellerDashboard?.availableBalance || 500));
                  setIsPayoutModalOpen(true);
                }}
                disabled={(sellerDashboard?.availableBalance || 0) < 500}
                className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-bold transition shadow-sm disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
              >
                <DollarSign className="w-4 h-4" />
                <span>Request Payout</span>
              </button>
            </div>
          </div>

          {/* Seller Projects Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Your Submitted Projects</h3>
              <span className="text-xs text-slate-500 font-medium">{sellerDashboard?.projects.length ?? 0} projects listed</span>
            </div>

            {sellerDashboard?.projects.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <Code2 className="w-12 h-12 text-slate-300 mx-auto" />
                <h4 className="text-sm font-bold text-slate-800">You haven't submitted any projects yet</h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Start monetizing your code today. Click "Submit New Project" to upload your software for review.
                </p>
                <button
                  onClick={() => handleOpenSellModal()}
                  className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition"
                >
                  Submit Your First Project
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold uppercase text-[10px] tracking-wider border-b border-slate-100">
                    <tr>
                      <th className="px-5 py-3.5">Project</th>
                      <th className="px-4 py-3.5">Category</th>
                      <th className="px-4 py-3.5">Selling Price</th>
                      <th className="px-4 py-3.5">Sales / Views</th>
                      <th className="px-4 py-3.5">Review Status</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {sellerDashboard?.projects.map((proj) => (
                      <tr key={proj.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <img src={proj.thumbnailUrl} alt="" className="w-12 h-8 rounded-lg object-cover bg-slate-100" />
                            <div>
                              <p className="font-bold text-slate-900 line-clamp-1">{proj.title}</p>
                              <span className="text-[10px] text-slate-400">{proj.technologies}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">{proj.categoryName}</td>
                        <td className="px-4 py-4 font-bold text-slate-900">
                          {proj.isFree ? <span className="text-emerald-600">FREE</span> : `₹${proj.priceInInr}`}
                        </td>
                        <td className="px-4 py-4">
                          <span className="font-bold text-blue-600">{proj.purchaseCount} sales</span>
                          <span className="text-slate-400 block text-[10px]">{proj.viewCount} views</span>
                        </td>
                        <td className="px-4 py-4">
                          {getStatusBadge(proj.status)}
                          {proj.adminFeedback && (
                            <p className="text-[10px] text-rose-600 mt-1 max-w-xs font-semibold">
                              Notes: {proj.adminFeedback}
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {proj.status === 'Changes Requested' || proj.status === 'Draft' ? (
                              <button
                                onClick={() => handleOpenSellModal(proj)}
                                className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 text-xs font-bold transition flex items-center gap-1 border border-amber-200"
                              >
                                <Edit className="w-3.5 h-3.5" />
                                <span>Edit &amp; Resubmit</span>
                              </button>
                            ) : (
                              <Link
                                to={`/projects/${proj.slug || proj.id}`}
                                className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-bold transition flex items-center gap-1"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>View</span>
                              </Link>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Recent Earnings & Payout History */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Earnings Ledger */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 space-y-4">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-600" />
                <span>Recent Sales &amp; Earnings (90% Split)</span>
              </h3>
              {sellerDashboard?.recentEarnings.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No sales recorded yet.</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {sellerDashboard?.recentEarnings.map((earn) => (
                    <div key={earn.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-slate-900">{earn.projectTitle}</p>
                        <span className="text-[10px] text-slate-400">{new Date(earn.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-extrabold text-emerald-600">+₹{earn.sellerAmount.toFixed(2)}</span>
                        <span className="text-[10px] text-slate-400 block">(Order: ₹{earn.orderAmount} • Fee: ₹{earn.platformFee})</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Payout History */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 space-y-4">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-600" />
                <span>Payout Withdrawal History</span>
              </h3>
              {sellerDashboard?.recentPayouts.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No withdrawal requests made yet.</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {sellerDashboard?.recentPayouts.map((pay) => (
                    <div key={pay.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-slate-900">₹{pay.amount.toFixed(2)} via {pay.payoutMethod}</p>
                        <span className="text-[10px] text-slate-400">{pay.accountDetails}</span>
                      </div>
                      <div className="text-right">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          pay.status === 'Processed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : pay.status === 'Rejected'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {pay.status}
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">{new Date(pay.requestedAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: Sell Project Modal */}
      <SellProjectModal
        isOpen={isSellModalOpen}
        onClose={() => {
          setIsSellModalOpen(false);
          setEditingProject(null);
        }}
        onSuccess={() => {
          loadData();
          setActiveTab('seller');
        }}
        categories={categories}
        editingProject={editingProject}
      />

      {/* MODAL 2: Request Payout Modal */}
      {isPayoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">Request Earnings Withdrawal</h3>
              <button onClick={() => setIsPayoutModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePayoutSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Withdrawal Amount (INR ₹)
                </label>
                <input
                  type="number"
                  min="500"
                  max={sellerDashboard?.availableBalance || 500}
                  required
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(Number(e.target.value))}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Max available: ₹{sellerDashboard?.availableBalance.toFixed(2) ?? '0.00'} (Min ₹500)
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Payout Method
                </label>
                <select
                  value={payoutMethod}
                  onChange={(e) => setPayoutMethod(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900"
                >
                  <option value="UPI">UPI ID (Google Pay, PhonePe, Paytm)</option>
                  <option value="Bank Transfer">Direct Bank Transfer (NEFT/IMPS)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  {payoutMethod === 'UPI' ? 'UPI ID Address' : 'Bank Account Details'}
                </label>
                <input
                  type="text"
                  required
                  value={accountDetails}
                  onChange={(e) => setAccountDetails(e.target.value)}
                  placeholder={payoutMethod === 'UPI' ? 'e.g. yourname@okhdfcbank' : 'A/C No, IFSC Code, Account Holder Name'}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-900"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsPayoutModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={requestingPayout}
                  className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl text-xs font-bold shadow-md hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50"
                >
                  {requestingPayout ? 'Submitting...' : 'Confirm Withdrawal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Submit Project Review Modal */}
      {reviewModalProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Rate &amp; Review Project</h3>
                <p className="text-xs text-slate-500 line-clamp-1">{reviewModalProject.title}</p>
              </div>
              <button onClick={() => setReviewModalProject(null)} className="text-slate-400 hover:text-slate-600">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-2">
                  Star Rating
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1 transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= reviewRating
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-slate-200'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs font-bold text-slate-600 ml-2">{reviewRating} of 5 Stars</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Feedback Comment
                </label>
                <textarea
                  rows={3}
                  required
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="Share your experience: source code quality, ease of setup, documentation clarity..."
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setReviewModalProject(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md disabled:opacity-50"
                >
                  {submittingReview ? 'Submitting...' : 'Post Verified Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
