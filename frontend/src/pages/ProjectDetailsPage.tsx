import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  Download,
  Lock,
  CheckCircle2,
  PlayCircle,
  FileCode,
  FileText,
  Presentation,
  ShieldCheck,
  Star,
  ArrowLeft,
  Share2,
  Check,
  ExternalLink,
  Laptop,
  ArrowRight,
  Database,
  User,
  Sparkles,
  HelpCircle,
  X,
  CreditCard,
  Building,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { GithubIcon } from '../components/common/Icons';
import { projectsApi } from '../api/projectsApi';
import type { ProjectProduct, ProjectReview } from '../types/projects';
import { useAuth } from '../auth/AuthContext';
import { showSuccessAlert, showErrorAlert } from '../utils/sweetAlert';

export const ProjectDetailsPage: React.FC = () => {
  const { identifier } = useParams<{ identifier: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [project, setProject] = useState<ProjectProduct | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedScreenshot, setSelectedScreenshot] = useState<string>('');

  // Purchase & Checkout Modal
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);
  const [isPurchasing, setIsPurchasing] = useState<boolean>(false);
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'netbanking'>('upi');
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Review Submission
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewText, setReviewText] = useState<string>('');
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);

  useEffect(() => {
    if (identifier) loadProject(identifier);
  }, [identifier]);

  const loadProject = async (idOrSlug: string) => {
    try {
      setLoading(true);
      const data = await projectsApi.getProject(idOrSlug);
      setProject(data);
      if (data.screenshots && data.screenshots.length > 0) {
        setSelectedScreenshot(data.screenshots[0]);
      } else {
        setSelectedScreenshot(data.thumbnailUrl);
      }
    } catch (err) {
      console.error('Failed to load project details', err);
    } finally {
      setLoading(false);
    }
  };

  const handleExecutePurchase = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!project) return;

    try {
      setIsPurchasing(true);
      setStatusMessage(null);

      const order = await projectsApi.createOrder(project.id);

      if (order.isFreeAccessGranted) {
        setStatusMessage({ type: 'success', text: 'Free access granted! All files are now available below for download.' });
        setIsCheckoutOpen(false);
        await loadProject(project.id);
        return;
      }

      // Complete payment verification
      const verify = await projectsApi.verifyPayment(project.id, order.orderId, order.paymentSessionId);
      if (verify.success) {
        setStatusMessage({ type: 'success', text: 'Payment successful! Full deliverables and source code unlocked.' });
        setIsCheckoutOpen(false);
        await loadProject(project.id);
      } else {
        setStatusMessage({ type: 'error', text: 'Payment verification failed. Please try again.' });
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Payment processing failed.' });
    } finally {
      setIsPurchasing(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project || !user) return;
    if (!reviewText.trim()) {
      showErrorAlert('Please provide feedback comments.');
      return;
    }

    try {
      setSubmittingReview(true);
      await projectsApi.submitReview(project.id, {
        rating: reviewRating,
        reviewText: reviewText.trim(),
      });
      await showSuccessAlert('Review Submitted!', 'Thank you for your rating and feedback.');
      setReviewText('');
      await loadProject(project.id);
    } catch (err: any) {
      showErrorAlert(err.message || 'Failed to submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const getResourceIcon = (type: string) => {
    const t = type.toLowerCase();
    if (t.includes('source') || t.includes('zip') || t.includes('code')) return <FileCode className="w-5 h-5 text-blue-600" />;
    if (t.includes('ppt') || t.includes('presentation')) return <Presentation className="w-5 h-5 text-amber-600" />;
    if (t.includes('database') || t.includes('sql')) return <Database className="w-5 h-5 text-purple-600" />;
    return <FileText className="w-5 h-5 text-emerald-600" />;
  };

  const getYouTubeEmbedUrl = (url: string) => {
    if (!url) return '';
    if (url.includes('embed')) return url;
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|v\/|embed\/))([\w-]{11})/);
    return match ? `https://www.youtube.com/embed/${match[1]}` : url;
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center space-y-3">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs text-slate-500 font-medium">Loading project specification...</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <FolderKanban className="w-16 h-16 text-slate-300 mx-auto" />
        <h2 className="text-xl font-bold text-slate-800">Project Not Found</h2>
        <p className="text-sm text-slate-500">The requested software project could not be located in the marketplace.</p>
        <Link to="/projects" className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-bold">
          <ArrowLeft className="w-4 h-4" /> Return to Marketplace
        </Link>
      </div>
    );
  }

  const allScreenshots = project.screenshots.length > 0 ? project.screenshots : [project.thumbnailUrl];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Breadcrumb Navigation */}
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <Link to="/projects" className="hover:text-blue-600 transition flex items-center gap-1">
          <FolderKanban className="w-3.5 h-3.5" /> Project Marketplace
        </Link>
        <span>/</span>
        <span className="text-slate-900 font-semibold truncate max-w-md">{project.title}</span>
      </div>

      {statusMessage && (
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-3">
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <Lock className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <p className="text-sm font-semibold">{statusMessage.text}</p>
          </div>
          <button
            onClick={() => setStatusMessage(null)}
            className="text-xs font-bold hover:underline"
          >
            Close
          </button>
        </div>
      )}

      {/* Main Grid: Left Details & Right Checkout Sticky */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column (2 Cols) */}
        <div className="lg:col-span-2 space-y-8">
          {/* Header Info */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                {project.categoryName}
              </span>
              {project.badgeText && (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                  {project.badgeText}
                </span>
              )}
              {project.discountPercentage > 0 && (
                <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-rose-50 text-rose-700 border border-rose-200">
                  {project.discountPercentage}% OFF
                </span>
              )}
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                Level: {project.difficultyLevel}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-snug">
              {project.title}
            </h1>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              {project.shortDescription || project.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-slate-500 font-medium">
              <span className="flex items-center gap-1 text-slate-800 font-bold">
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" /> {project.rating.toFixed(1)} Rating ({project.reviewCount || project.purchaseCount} reviews)
              </span>
              <span>•</span>
              <span>{project.purchaseCount} Verified Downloads</span>
              <span>•</span>
              <span className="text-slate-700">
                Seller: <strong className="text-blue-600">{project.sellerName}</strong>
              </span>
            </div>

            {/* Live Demo & GitHub External Links */}
            {(project.livePreviewUrl || project.githubUrl) && (
              <div className="flex flex-wrap gap-3 pt-2">
                {project.livePreviewUrl && (
                  <a
                    href={project.livePreviewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition flex items-center gap-1.5 border border-blue-200"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Launch Live Preview</span>
                  </a>
                )}
                {project.githubUrl && (
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition flex items-center gap-1.5"
                  >
                    <GithubIcon className="w-3.5 h-3.5" />
                    <span>View GitHub Repo</span>
                  </a>
                )}
              </div>
            )}

            {/* Tech Stack Pills */}
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Technologies &amp; Architecture
              </span>
              <div className="flex flex-wrap gap-2">
                {project.technologies.split(',').map((t, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 rounded-xl bg-slate-100 text-slate-800 text-xs font-semibold"
                  >
                    {t.trim()}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Screenshots Gallery */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Laptop className="w-4 h-4 text-blue-600" />
              <span>Project Interface &amp; Screenshots</span>
            </h2>

            {/* Main Preview */}
            <div className="aspect-video w-full rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shadow-inner">
              <img
                src={selectedScreenshot || project.thumbnailUrl}
                alt="Selected screenshot"
                className="w-full h-full object-cover"
              />
            </div>

            {/* Thumbnails Strip */}
            {allScreenshots.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-none">
                {allScreenshots.map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedScreenshot(s)}
                    className={`w-24 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                      selectedScreenshot === s
                        ? 'border-blue-600 ring-2 ring-blue-600/30'
                        : 'border-slate-200 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={s} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Detailed Overview */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">Project Overview &amp; Specifications</h2>
            <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {project.overviewDescription}
            </div>
          </div>

          {/* Key Features Checklist */}
          {project.featuresList && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4 shadow-xs">
              <h2 className="text-base font-bold text-slate-900">Key Features &amp; Modules Included</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {project.featuresList
                  .split('\n')
                  .filter((f) => f.trim().length > 0)
                  .map((feat, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs font-semibold text-slate-800">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{feat.replace(/^[•\-\*]\s*/, '')}</span>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* System Requirements & Installation Guide */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">Installation Guide &amp; Requirements</h2>
            <div className="space-y-3">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-xs space-y-1">
                <span className="font-bold text-slate-700 uppercase">Pre-requisites:</span>
                <p className="text-slate-600">{project.systemRequirements}</p>
              </div>

              {project.installationGuide ? (
                <div className="p-4 bg-slate-900 text-slate-200 rounded-2xl font-mono text-xs overflow-x-auto whitespace-pre-wrap">
                  {project.installationGuide}
                </div>
              ) : (
                <p className="text-xs text-slate-400">Step-by-step setup guide is included in the project ZIP package.</p>
              )}
            </div>
          </div>

          {/* Demo Video Walkthrough */}
          {project.demoVideoUrl && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-3 shadow-xs">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <PlayCircle className="w-5 h-5 text-blue-600" />
                <span>Live Project Demonstration Walkthrough</span>
              </div>
              <div className="aspect-video w-full rounded-2xl overflow-hidden bg-slate-900 shadow-inner">
                <iframe
                  src={getYouTubeEmbedUrl(project.demoVideoUrl)}
                  title={project.title}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          )}

          {/* Customer Reviews & Ratings Section */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Customer Ratings &amp; Reviews</h2>
                <p className="text-xs text-slate-500">Verified feedback from developers who purchased this project.</p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-black text-slate-900 flex items-center gap-1.5">
                  <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                  <span>{project.rating.toFixed(1)}</span>
                </div>
                <span className="text-[10px] text-slate-400 font-medium">{project.reviews.length} reviews</span>
              </div>
            </div>

            {/* Leave Review Form (if purchased) */}
            {project.hasPurchased && (
              <form onSubmit={handleReviewSubmit} className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <h3 className="text-xs font-bold text-slate-800 uppercase">Write a Verified Review</h3>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setReviewRating(s)}
                      className="p-1 hover:scale-110 transition-transform"
                    >
                      <Star className={`w-5 h-5 ${s <= reviewRating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'}`} />
                    </button>
                  ))}
                  <span className="text-xs font-semibold text-slate-600 ml-2">{reviewRating} Stars</span>
                </div>
                <textarea
                  rows={2}
                  required
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="Share your experience with this codebase..."
                  className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition disabled:opacity-50"
                >
                  {submittingReview ? 'Posting...' : 'Post Review'}
                </button>
              </form>
            )}

            {/* Reviews List */}
            {project.reviews.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No reviews submitted yet. Be the first to review after purchasing!</p>
            ) : (
              <div className="space-y-4">
                {project.reviews.map((rev) => (
                  <div key={rev.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-xs">{rev.buyerName}</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">Verified Buyer</span>
                      </div>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star key={s} className={`w-3.5 h-3.5 ${s <= rev.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-200'}`} />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{rev.reviewText}</p>
                    <span className="text-[10px] text-slate-400 block">{new Date(rev.createdAt).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Sticky Column: Pricing & Purchase */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-xl sticky top-24">
            {/* Price Header */}
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Instant License Price
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                {project.isFree ? (
                  <span className="text-3xl font-black text-emerald-600">FREE</span>
                ) : (
                  <>
                    <span className="text-3xl font-extrabold text-slate-900">₹{project.priceInInr}</span>
                    {project.originalPriceInInr && project.originalPriceInInr > project.priceInInr && (
                      <span className="text-sm text-slate-400 line-through">₹{project.originalPriceInInr}</span>
                    )}
                  </>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                One-time payment • Lifetime access • Free future updates
              </p>
            </div>

            {/* Action Button */}
            {project.hasPurchased ? (
              <div className="space-y-2">
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-center gap-2">
                  <Check className="w-4 h-4" /> You own this project
                </div>
                {project.zipFileUrl && (
                  <a
                    href={project.zipFileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 transition hover:scale-102"
                  >
                    <Download className="w-4 h-4" /> Download Source Code (ZIP)
                  </a>
                )}
              </div>
            ) : (
              <button
                onClick={() => setIsCheckoutOpen(true)}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-xl shadow-blue-600/30 transition hover:scale-102 cursor-pointer"
              >
                <span>{project.isFree ? 'Claim Free Project' : `Buy Now for ₹${project.priceInInr}`}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {/* Deliverables Checklist */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                Deliverables Included
              </span>
              <ul className="space-y-2 text-xs text-slate-600">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Complete Tested Source Code (ZIP)</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Step-by-Step Installation Guide</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Project Documentation &amp; Synopsis</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>{project.licenseType}</span>
                </li>
              </ul>
            </div>

            {/* Seller Info Card */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase">Developer / Publisher</span>
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs uppercase">
                  {project.sellerName[0] || 'D'}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800">{project.sellerName}</p>
                  <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" /> Verified Publisher
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CHECKOUT MODAL */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95">
            <div className="px-6 py-5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                <h3 className="font-bold text-base">Secure Checkout</h3>
              </div>
              <button onClick={() => setIsCheckoutOpen(false)} className="text-white/80 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Item Summary */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-3">
                <img src={project.thumbnailUrl} alt="" className="w-14 h-10 rounded-lg object-cover bg-slate-200" />
                <div className="flex-1">
                  <h4 className="font-bold text-slate-900 text-xs line-clamp-1">{project.title}</h4>
                  <span className="text-[10px] text-slate-400">{project.licenseType}</span>
                </div>
                <span className="font-black text-slate-900 text-sm">₹{project.priceInInr}</span>
              </div>

              {/* Price Breakdown */}
              <div className="space-y-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
                <div className="flex justify-between">
                  <span>Project Subtotal:</span>
                  <span className="font-semibold text-slate-800">₹{project.priceInInr}</span>
                </div>
                <div className="flex justify-between">
                  <span>Marketplace Platform Fee:</span>
                  <span className="text-emerald-600 font-semibold">₹0.00 (Waived)</span>
                </div>
                <div className="flex justify-between font-bold text-slate-900 text-sm pt-2 border-t border-slate-200">
                  <span>Total Amount Due:</span>
                  <span className="text-blue-600 font-black">₹{project.priceInInr}</span>
                </div>
              </div>

              {/* Payment Methods */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-700 uppercase">Select Payment Mode</span>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {[
                    { id: 'upi', label: 'UPI / QR' },
                    { id: 'card', label: 'Debit / Card' },
                    { id: 'netbanking', label: 'Net Banking' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id as any)}
                      className={`py-2 px-3 rounded-xl border font-bold transition text-center ${
                        paymentMethod === m.id
                          ? 'bg-blue-50 border-blue-600 text-blue-700'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100 text-[11px] text-emerald-800 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>256-Bit SSL Encrypted &bull; Instant Code Download Access</span>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCheckoutOpen(false)}
                  className="w-1/3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleExecutePurchase}
                  disabled={isPurchasing}
                  className="flex-1 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-extrabold transition shadow-md disabled:opacity-50"
                >
                  {isPurchasing ? 'Processing Order...' : `Pay ₹${project.priceInInr} & Unlock`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
