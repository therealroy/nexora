import React, { useState, useEffect } from 'react';
import {
  Headphones,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  Send,
  Paperclip,
  AlertCircle,
  X,
  FileText,
  RotateCcw,
  Sparkles,
  Bot,
  User,
  ShieldCheck,
  ChevronRight,
  RefreshCw,
  FolderKanban
} from 'lucide-react';
import { supportApi } from '../api/supportApi';
import type {
  SupportTicket,
  SupportCategory,
  SupportAttachment,
} from '../types/support';
import { useAuth } from '../auth/AuthContext';
import { showErrorAlert, showToast } from '../utils/sweetAlert';

export const SupportPage: React.FC = () => {
  const { user } = useAuth();

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [categories, setCategories] = useState<SupportCategory[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // New Ticket Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [subject, setSubject] = useState<string>('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [priority, setPriority] = useState<string>('Medium');
  const [message, setMessage] = useState<string>('');
  const [attachmentUrl, setAttachmentUrl] = useState<string>('');
  const [attachmentName, setAttachmentName] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Chat reply state
  const [replyText, setReplyText] = useState<string>('');
  const [replyAttachmentUrl, setReplyAttachmentUrl] = useState<string>('');
  const [isSendingReply, setIsSendingReply] = useState<boolean>(false);
  const [bannerMsg, setBannerMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [cats, myTickets] = await Promise.all([
        supportApi.getCategories(),
        supportApi.getMyTickets(),
      ]);
      setCategories(cats);
      setTickets(myTickets);

      if (cats.length > 0 && !categoryId) {
        setCategoryId(cats[0].id);
      }

      if (myTickets.length > 0 && !selectedTicket) {
        setSelectedTicket(myTickets[0]);
      }
    } catch (err) {
      console.error('Failed to load support data', err);
    } finally {
      setLoading(false);
    }
  };

  const refreshSelectedTicket = async (ticketId: string) => {
    try {
      const updated = await supportApi.getTicket(ticketId);
      setSelectedTicket(updated);
      const allTickets = await supportApi.getMyTickets();
      setTickets(allTickets);
    } catch (err) {
      console.error('Failed to refresh ticket', err);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;

    try {
      setIsSubmitting(true);
      const selectedCat = categories.find((c) => c.id === categoryId);

      const attachments: SupportAttachment[] = [];
      if (attachmentUrl.trim()) {
        attachments.push({
          fileName: attachmentName.trim() || 'Attachment',
          fileUrl: attachmentUrl.trim(),
          fileSize: '1.5 MB',
        });
      }

      const newTicket = await supportApi.createTicket({
        subject,
        categoryId: categoryId || undefined,
        categoryName: selectedCat ? selectedCat.name : 'General',
        priority,
        message,
        attachments: attachments.length > 0 ? attachments : undefined,
      });

      setIsCreateModalOpen(false);
      setSubject('');
      setMessage('');
      setAttachmentUrl('');
      setAttachmentName('');
      setBannerMsg({ type: 'success', text: `Support ticket ${newTicket.ticketId} created successfully.` });

      await loadInitialData();
      setSelectedTicket(newTicket);
    } catch (err: any) {
      setBannerMsg({ type: 'error', text: err.message || 'Failed to submit ticket.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;

    try {
      setIsSendingReply(true);

      const attachments: SupportAttachment[] = [];
      if (replyAttachmentUrl.trim()) {
        attachments.push({
          fileName: 'User Attachment',
          fileUrl: replyAttachmentUrl.trim(),
          fileSize: '1.2 MB',
        });
      }

      await supportApi.sendMessage(selectedTicket.id, {
        message: replyText,
        attachments: attachments.length > 0 ? attachments : undefined,
      });

      setReplyText('');
      setReplyAttachmentUrl('');
      await refreshSelectedTicket(selectedTicket.id);
      showToast('Reply message delivered!');
    } catch (err: any) {
      showErrorAlert('Message Failed', err.message || 'Failed to deliver message.');
    } finally {
      setIsSendingReply(false);
    }
  };

  const handleReopen = async (ticketId: string) => {
    try {
      await supportApi.reopenTicket(ticketId);
      await refreshSelectedTicket(ticketId);
      showToast('Ticket reopened successfully.');
    } catch (err: any) {
      showErrorAlert('Reopen Failed', err.message || 'Failed to reopen ticket.');
    }
  };

  const getPriorityBadgeClass = (priority: string) => {
    switch (priority?.toLowerCase()) {
      case 'urgent':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'high':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'medium':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'open':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'in progress':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'waiting for user':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'resolved':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'closed':
        return 'bg-slate-100 text-slate-600 border-slate-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const filteredTickets = tickets.filter((t) => {
    const matchesSearch =
      t.ticketId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.categoryName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === 'all' ? true : t.status.toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-4">
      {/* Compact Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            Customer Support & Technical Helpdesk
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Submit and track tickets for platform job sync, ATS scoring, or order fulfillment.
          </p>
        </div>

        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" /> Create Support Ticket
        </button>
      </div>

      {bannerMsg && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between ${
            bannerMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2.5 text-xs font-semibold">
            {bannerMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{bannerMsg.text}</span>
          </div>
          <button onClick={() => setBannerMsg(null)} className="text-xs font-bold hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Two Column Workspace: Ticket List (Left) + Active Conversation (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Section: Tickets List (4 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-3">
            {/* Search & Status Filters */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search by ticket ID or subject..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-[11px]">
              {['all', 'open', 'in progress', 'waiting for user', 'resolved', 'closed'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-lg font-bold capitalize whitespace-nowrap transition-colors ${
                    statusFilter === st
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Ticket Items */}
          <div className="space-y-2.5 max-h-[650px] overflow-y-auto pr-1">
            {loading ? (
              <div className="p-8 text-center text-xs text-slate-500">
                <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                Loading your support tickets...
              </div>
            ) : filteredTickets.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 space-y-2">
                <Headphones className="w-8 h-8 text-slate-300 mx-auto" />
                <h4 className="text-xs font-bold text-slate-800">No Tickets Found</h4>
                <p className="text-[11px] text-slate-500">
                  {tickets.length === 0
                    ? "You haven't opened any support requests yet."
                    : 'No tickets match the selected filter.'}
                </p>
                <button
                  onClick={() => setIsCreateModalOpen(true)}
                  className="mt-2 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-[11px] font-bold"
                >
                  Open Ticket
                </button>
              </div>
            ) : (
              filteredTickets.map((t) => {
                const isSelected = selectedTicket?.id === t.id;
                return (
                  <div
                    key={t.id}
                    onClick={() => {
                      setSelectedTicket(t);
                      refreshSelectedTicket(t.id);
                    }}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-2 text-xs ${
                      isSelected
                        ? 'bg-blue-50/70 border-blue-300 shadow-xs'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-slate-700 text-[11px]">
                          {t.ticketId}
                        </span>
                        {t.unreadForUser && (
                          <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
                        )}
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-extrabold border ${getStatusBadgeClass(
                          t.status
                        )}`}
                      >
                        {t.status}
                      </span>
                    </div>

                    <h4 className="font-bold text-slate-900 line-clamp-1 leading-snug">
                      {t.subject}
                    </h4>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                      <span className="truncate max-w-[150px]">{t.categoryName}</span>
                      <span
                        className={`px-1.5 py-0.2 rounded font-semibold text-[10px] border ${getPriorityBadgeClass(
                          t.priority
                        )}`}
                      >
                        {t.priority}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Section: Conversation Timeline (7 Cols) */}
        <div className="lg:col-span-7">
          {selectedTicket ? (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden flex flex-col h-[580px]">
              {/* Header */}
              <div className="p-5 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between gap-4 shrink-0">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-blue-700 text-xs bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      {selectedTicket.ticketId}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-extrabold border ${getStatusBadgeClass(
                        selectedTicket.status
                      )}`}
                    >
                      {selectedTicket.status}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-extrabold border ${getPriorityBadgeClass(
                        selectedTicket.priority
                      )}`}
                    >
                      {selectedTicket.priority} Priority
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 truncate">
                    {selectedTicket.subject}
                  </h3>
                  <div className="text-[11px] text-slate-500">
                    Category: <strong className="text-slate-700">{selectedTicket.categoryName}</strong> • Created{' '}
                    {new Date(selectedTicket.createdAt).toLocaleDateString()}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => refreshSelectedTicket(selectedTicket.id)}
                    title="Refresh conversation"
                    className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 transition cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>

                  {selectedTicket.status === 'Closed' && (
                    <button
                      onClick={() => handleReopen(selectedTicket.id)}
                      className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition flex items-center gap-1 shadow-2xs"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Reopen Ticket
                    </button>
                  )}
                </div>
              </div>

              {/* Chat Messages Timeline */}
              <div className="flex-1 p-5 overflow-y-auto space-y-4 bg-[#F8FAFC]">
                {selectedTicket.messages.map((m) => {
                  const isUser = m.senderRole === 'User';
                  return (
                    <div
                      key={m.id}
                      className={`flex gap-3 max-w-[85%] ${
                        isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'
                      }`}
                    >
                      {/* Avatar */}
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 shadow-2xs ${
                          isUser
                            ? 'bg-blue-600 text-white'
                            : 'bg-purple-600 text-white'
                        }`}
                      >
                        {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                      </div>

                      {/* Bubble */}
                      <div className="space-y-1 min-w-0">
                        <div
                          className={`flex items-center gap-2 text-[10px] text-slate-500 ${
                            isUser ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          <span className="font-bold text-slate-700">{m.senderName}</span>
                          {!isUser && (
                            <span className="px-1.5 py-0.2 rounded bg-purple-100 text-purple-800 font-extrabold uppercase text-[9px]">
                              Support Staff
                            </span>
                          )}
                          <span>• {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>

                        <div
                          className={`p-3.5 rounded-2xl text-xs leading-relaxed shadow-2xs ${
                            isUser
                              ? 'bg-blue-600 text-white rounded-tr-none'
                              : 'bg-white text-slate-800 border border-slate-200/90 rounded-tl-none'
                          }`}
                        >
                          <p className="whitespace-pre-line">{m.message}</p>

                          {/* Attachments */}
                          {m.attachments && m.attachments.length > 0 && (
                            <div className="mt-2.5 pt-2 border-t border-white/20 space-y-1">
                              {m.attachments.map((att, i) => (
                                <a
                                  key={i}
                                  href={att.fileUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                                    isUser
                                      ? 'bg-white/20 hover:bg-white/30 text-white'
                                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                  }`}
                                >
                                  <Paperclip className="w-3.5 h-3.5" />
                                  <span>{att.fileName}</span>
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Chat Reply Box */}
              {selectedTicket.status === 'Closed' ? (
                <div className="p-4 bg-slate-100 border-t border-slate-200 text-center text-xs text-slate-500">
                  This ticket has been marked as <strong>Closed</strong>. Click "Reopen Ticket" above to continue this discussion.
                </div>
              ) : (
                <form onSubmit={handleSendReply} className="p-4 border-t border-slate-200 bg-white space-y-3">
                  <textarea
                    rows={3}
                    placeholder="Type your response to the support specialist..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-transparent"
                    required
                  />

                  <div className="flex items-center justify-between gap-3">
                    <input
                      type="text"
                      placeholder="Attach screenshot / file URL (optional)..."
                      value={replyAttachmentUrl}
                      onChange={(e) => setReplyAttachmentUrl(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs placeholder-slate-400 font-mono text-[11px]"
                    />

                    <button
                      type="submit"
                      disabled={isSendingReply || !replyText.trim()}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-xs disabled:opacity-50 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {isSendingReply ? 'Sending...' : 'Send Reply'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-8 text-center flex flex-col items-center justify-center space-y-3 min-h-[280px] shadow-xs">
              <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center">
                <Headphones className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-800">Support Ticket Workspace</h3>
                <p className="text-xs text-slate-500 max-w-sm">
                  Select a ticket from the list on the left to review messages, replies, and status updates, or create a new request.
                </p>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="mt-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Create New Ticket
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Create Ticket Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateTicket}
            className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 sm:p-8 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Create Support Ticket</h3>
                <p className="text-[11px] text-slate-500">Provide details so our technical team can resolve your inquiry quickly.</p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Issue Subject <span className="text-rose-500">*</span></label>
              <input
                type="text"
                placeholder="Brief summary of the problem"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Category</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="Low">Low (General question)</option>
                  <option value="Medium">Medium (Standard issue)</option>
                  <option value="High">High (Impacting application flow)</option>
                  <option value="Urgent">Urgent (Payment / System blocked)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Message Description <span className="text-rose-500">*</span></label>
              <textarea
                rows={4}
                placeholder="Describe what occurred, any error messages displayed, and steps to reproduce..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200"
                required
              />
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <span className="font-bold text-slate-800 block">Screenshot or File Attachment (Optional)</span>
              <input
                type="text"
                placeholder="File label (e.g. error-screenshot.png)"
                value={attachmentName}
                onChange={(e) => setAttachmentName(e.target.value)}
                className="w-full p-2 rounded-lg border border-slate-200 mb-1 text-[11px]"
              />
              <input
                type="text"
                placeholder="Direct file or image URL (https://...)"
                value={attachmentUrl}
                onChange={(e) => setAttachmentUrl(e.target.value)}
                className="w-full p-2 rounded-lg border border-slate-200 font-mono text-[11px]"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="px-3 py-1.5 rounded-lg text-slate-600 font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold transition shadow-xs disabled:opacity-50"
              >
                {isSubmitting ? 'Submitting...' : 'Submit Ticket'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

