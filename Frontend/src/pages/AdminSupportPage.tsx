import React, { useState, useEffect } from 'react';
import {
  Headphones,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Send,
  AlertCircle,
  X,
  FileText,
  User,
  ShieldCheck,
  RefreshCw,
  Plus,
  MessageSquare,
  Lock,
  Paperclip,
  Check,
  RotateCcw,
  Sliders,
  ChevronDown
} from 'lucide-react';
import { supportApi } from '../api/supportApi';
import type {
  SupportTicket,
  SupportDashboardStats,
  SupportCategory,
  SupportAttachment,
} from '../types/support';

export const AdminSupportPage: React.FC = () => {
  const [stats, setStats] = useState<SupportDashboardStats>({
    totalTickets: 0,
    openTickets: 0,
    inProgressTickets: 0,
    waitingForUserTickets: 0,
    resolvedTickets: 0,
    closedTickets: 0,
  });

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [categories, setCategories] = useState<SupportCategory[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');

  // Active sub-tab in ticket drawer: conversation vs internal notes
  const [activeDrawerTab, setActiveDrawerTab] = useState<'chat' | 'notes'>('chat');

  // Reply state
  const [adminReplyText, setAdminReplyText] = useState<string>('');
  const [adminReplyAttachment, setAdminReplyAttachment] = useState<string>('');
  const [isSendingReply, setIsSendingReply] = useState<boolean>(false);

  // Internal Note state
  const [internalNoteText, setInternalNoteText] = useState<string>('');
  const [isSavingNote, setIsSavingNote] = useState<boolean>(false);

  // Assign staff state
  const [staffName, setStaffName] = useState<string>('');
  const [isAssigning, setIsAssigning] = useState<boolean>(false);

  // Category management modal
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState<boolean>(false);
  const [newCatName, setNewCatName] = useState<string>('');
  const [newCatDesc, setNewCatDesc] = useState<string>('');

  useEffect(() => {
    loadAllData();
  }, [statusFilter, categoryFilter, priorityFilter]);

  const loadAllData = async () => {
    try {
      setLoading(true);
      const [statsData, ticketsData, catsData] = await Promise.all([
        supportApi.adminGetStats(),
        supportApi.adminGetTickets({
          status: statusFilter === 'all' ? undefined : statusFilter,
          category: categoryFilter === 'all' ? undefined : categoryFilter,
          priority: priorityFilter === 'all' ? undefined : priorityFilter,
          search: searchQuery || undefined,
        }),
        supportApi.getCategories(),
      ]);

      setStats(statsData);
      setTickets(ticketsData);
      setCategories(catsData);

      if (selectedTicket) {
        const refreshed = await supportApi.adminGetTicket(selectedTicket.id);
        setSelectedTicket(refreshed);
      }
    } catch (err) {
      console.error('Failed to load admin support data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectTicket = async (ticket: SupportTicket) => {
    try {
      const full = await supportApi.adminGetTicket(ticket.id);
      setSelectedTicket(full);
      // update list item unread flag
      setTickets((prev) =>
        prev.map((t) => (t.id === ticket.id ? { ...t, unreadForAdmin: false } : t))
      );
    } catch (err) {
      console.error('Failed to load full ticket', err);
    }
  };

  const handleSendAdminReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !adminReplyText.trim()) return;

    try {
      setIsSendingReply(true);

      const attachments: SupportAttachment[] = [];
      if (adminReplyAttachment.trim()) {
        attachments.push({
          fileName: 'Staff Attachment',
          fileUrl: adminReplyAttachment.trim(),
          fileSize: '1.2 MB',
        });
      }

      await supportApi.adminSendReply(selectedTicket.id, {
        message: adminReplyText,
        attachments: attachments.length > 0 ? attachments : undefined,
      });

      setAdminReplyText('');
      setAdminReplyAttachment('');
      const updated = await supportApi.adminGetTicket(selectedTicket.id);
      setSelectedTicket(updated);
      await loadAllData();
    } catch (err: any) {
      alert(err.message || 'Failed to send admin reply.');
    } finally {
      setIsSendingReply(false);
    }
  };

  const handleSaveInternalNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !internalNoteText.trim()) return;

    try {
      setIsSavingNote(true);
      await supportApi.adminAddNote(selectedTicket.id, internalNoteText.trim());
      setInternalNoteText('');
      const updated = await supportApi.adminGetTicket(selectedTicket.id);
      setSelectedTicket(updated);
    } catch (err: any) {
      alert(err.message || 'Failed to save staff note.');
    } finally {
      setIsSavingNote(false);
    }
  };

  const handleStatusChange = async (ticketId: string, newStatus: string) => {
    try {
      await supportApi.adminUpdateStatus(ticketId, newStatus);
      if (selectedTicket?.id === ticketId) {
        setSelectedTicket((prev) => (prev ? { ...prev, status: newStatus } : null));
      }
      await loadAllData();
    } catch (err: any) {
      alert(err.message || 'Failed to update status.');
    }
  };

  const handlePriorityChange = async (ticketId: string, newPriority: string) => {
    try {
      await supportApi.adminUpdatePriority(ticketId, newPriority);
      if (selectedTicket?.id === ticketId) {
        setSelectedTicket((prev) => (prev ? { ...prev, priority: newPriority } : null));
      }
      await loadAllData();
    } catch (err: any) {
      alert(err.message || 'Failed to update priority.');
    }
  };

  const handleAssignStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !staffName.trim()) return;

    try {
      setIsAssigning(true);
      await supportApi.adminAssignTicket(selectedTicket.id, 'staff-assigned', staffName.trim());
      setSelectedTicket((prev) => (prev ? { ...prev, assignedToName: staffName.trim() } : null));
      setStaffName('');
      await loadAllData();
    } catch (err: any) {
      alert(err.message || 'Failed to assign staff.');
    } finally {
      setIsAssigning(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await supportApi.adminCreateCategory({
        name: newCatName,
        slug: newCatName.toLowerCase().replace(/ /g, '-'),
        description: newCatDesc,
        iconName: 'HelpCircle',
        displayOrder: categories.length + 1,
        isActive: true,
      });
      setIsCategoryModalOpen(false);
      setNewCatName('');
      setNewCatDesc('');
      const updatedCats = await supportApi.getCategories();
      setCategories(updatedCats);
    } catch (err: any) {
      alert(err.message || 'Failed to create category.');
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

  const filteredTickets = tickets.filter((t) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      t.ticketId.toLowerCase().includes(q) ||
      t.subject.toLowerCase().includes(q) ||
      t.userName.toLowerCase().includes(q) ||
      t.userEmail.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Headphones className="w-6 h-6 text-purple-600" />
            Support Ticket & Helpdesk Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Resolve user tickets, reply in real time, assign issues, change priorities, and store internal staff notes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsCategoryModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5" /> Manage Categories
          </button>
          <button
            onClick={() => loadAllData()}
            className="p-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition shadow-xs cursor-pointer"
            title="Refresh All Tickets"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-1">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total</span>
          <div className="text-2xl font-black text-slate-900">{stats.totalTickets}</div>
        </div>
        <div className="bg-white rounded-2xl border border-sky-200/80 p-4 shadow-2xs space-y-1 bg-sky-50/20">
          <span className="text-[11px] font-bold text-sky-700 uppercase tracking-wider">Open</span>
          <div className="text-2xl font-black text-sky-700">{stats.openTickets}</div>
        </div>
        <div className="bg-white rounded-2xl border border-blue-200/80 p-4 shadow-2xs space-y-1 bg-blue-50/20">
          <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">In Progress</span>
          <div className="text-2xl font-black text-blue-700">{stats.inProgressTickets}</div>
        </div>
        <div className="bg-white rounded-2xl border border-purple-200/80 p-4 shadow-2xs space-y-1 bg-purple-50/20">
          <span className="text-[11px] font-bold text-purple-700 uppercase tracking-wider">Waiting User</span>
          <div className="text-2xl font-black text-purple-700">{stats.waitingForUserTickets}</div>
        </div>
        <div className="bg-white rounded-2xl border border-emerald-200/80 p-4 shadow-2xs space-y-1 bg-emerald-50/20">
          <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Resolved</span>
          <div className="text-2xl font-black text-emerald-700">{stats.resolvedTickets}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-1 bg-slate-50">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Closed</span>
          <div className="text-2xl font-black text-slate-700">{stats.closedTickets}</div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search tickets by ID, user name, email, or subject..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-purple-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-medium text-slate-700"
          >
            <option value="all">All Statuses</option>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Waiting for User">Waiting for User</option>
            <option value="Resolved">Resolved</option>
            <option value="Closed">Closed</option>
          </select>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-medium text-slate-700"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
          </select>

          {/* Priority Filter */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-medium text-slate-700"
          >
            <option value="all">All Priorities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Urgent">Urgent</option>
          </select>
        </div>
      </div>

      {/* Main Split: Ticket Table (Left) + Detailed Inspector (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Table / List (7 cols if drawer open, 12 cols if closed) */}
        <div className={`${selectedTicket ? 'lg:col-span-6' : 'lg:col-span-12'} transition-all`}>
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Ticket ID</th>
                    <th className="px-4 py-3">User & Subject</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Last Active</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                        <div className="w-6 h-6 border-2 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                        Loading tickets...
                      </td>
                    </tr>
                  ) : filteredTickets.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                        No support tickets found matching criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredTickets.map((t) => {
                      const isSelected = selectedTicket?.id === t.id;
                      return (
                        <tr
                          key={t.id}
                          className={`hover:bg-slate-50/80 transition cursor-pointer ${
                            isSelected ? 'bg-purple-50/50' : ''
                          }`}
                          onClick={() => handleSelectTicket(t)}
                        >
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-slate-900 text-[11px]">
                                {t.ticketId}
                              </span>
                              {t.unreadForAdmin && (
                                <span className="w-2 h-2 rounded-full bg-purple-600 animate-pulse" />
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate max-w-[100px]">
                              {t.categoryName}
                            </div>
                          </td>

                          <td className="px-4 py-3.5">
                            <div className="font-bold text-slate-900 line-clamp-1">{t.subject}</div>
                            <div className="text-[11px] text-slate-500 truncate max-w-[180px]">
                              {t.userName} ({t.userEmail})
                            </div>
                          </td>

                          <td className="px-4 py-3.5">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-extrabold border ${getStatusBadgeClass(
                                t.status
                              )}`}
                            >
                              {t.status}
                            </span>
                          </td>

                          <td className="px-4 py-3.5">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-extrabold border ${getPriorityBadgeClass(
                                t.priority
                              )}`}
                            >
                              {t.priority}
                            </span>
                          </td>

                          <td className="px-4 py-3.5 text-[11px] text-slate-400">
                            {new Date(t.lastRepliedAt).toLocaleDateString()}
                          </td>

                          <td className="px-4 py-3.5 text-right">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectTicket(t);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 hover:bg-purple-100 font-bold text-[11px]"
                            >
                              Inspect
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Detailed Ticket Inspector / Conversation Panel (6 cols) */}
        {selectedTicket && (
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 shadow-md flex flex-col h-[750px] overflow-hidden">
            {/* Drawer Header */}
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-purple-700 text-xs bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                    {selectedTicket.ticketId}
                  </span>
                  <span className="text-xs text-slate-500 font-medium">
                    From <strong>{selectedTicket.userName}</strong> ({selectedTicket.userEmail})
                  </span>
                </div>
                <h3 className="font-bold text-sm text-slate-900 truncate mt-1">
                  {selectedTicket.subject}
                </h3>
              </div>

              <button
                onClick={() => setSelectedTicket(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Actions Bar */}
            <div className="px-4 py-2 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              {/* Status Select */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-500 font-bold">Status:</span>
                <select
                  value={selectedTicket.status}
                  onChange={(e) => handleStatusChange(selectedTicket.id, e.target.value)}
                  className="px-2 py-1 rounded-lg border border-slate-200 bg-white font-bold text-[11px]"
                >
                  <option value="Open">Open</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Waiting for User">Waiting for User</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>

              {/* Priority Select */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-500 font-bold">Priority:</span>
                <select
                  value={selectedTicket.priority}
                  onChange={(e) => handlePriorityChange(selectedTicket.id, e.target.value)}
                  className="px-2 py-1 rounded-lg border border-slate-200 bg-white font-bold text-[11px]"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>

              {/* Assign Staff */}
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  placeholder={selectedTicket.assignedToName || 'Assign Staff'}
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px] w-28"
                />
                <button
                  onClick={handleAssignStaff}
                  disabled={!staffName.trim()}
                  className="px-2 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 font-bold text-[10px] disabled:opacity-40"
                >
                  Set
                </button>
              </div>
            </div>

            {/* Tabs inside drawer */}
            <div className="flex border-b border-slate-200 px-4 bg-white shrink-0">
              <button
                onClick={() => setActiveDrawerTab('chat')}
                className={`py-2 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 ${
                  activeDrawerTab === 'chat'
                    ? 'border-purple-600 text-purple-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Conversation Timeline ({selectedTicket.messages.length})
              </button>
              <button
                onClick={() => setActiveDrawerTab('notes')}
                className={`py-2 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 ${
                  activeDrawerTab === 'notes'
                    ? 'border-purple-600 text-purple-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                Internal Staff Notes ({selectedTicket.internalNotes.length})
              </button>
            </div>

            {/* Content Body */}
            {activeDrawerTab === 'chat' ? (
              <div className="flex-1 flex flex-col min-h-0">
                {/* Messages Timeline */}
                <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-[#F8FAFC]">
                  {selectedTicket.messages.map((m) => {
                    const isAdmin = m.senderRole !== 'User';
                    return (
                      <div
                        key={m.id}
                        className={`flex gap-2.5 max-w-[90%] ${
                          isAdmin ? 'ml-auto flex-row-reverse' : 'mr-auto'
                        }`}
                      >
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 text-white shadow-2xs ${
                            isAdmin ? 'bg-purple-600' : 'bg-blue-600'
                          }`}
                        >
                          {isAdmin ? 'A' : 'U'}
                        </div>

                        <div className="space-y-1 min-w-0">
                          <div
                            className={`flex items-center gap-1.5 text-[10px] text-slate-500 ${
                              isAdmin ? 'justify-end' : 'justify-start'
                            }`}
                          >
                            <span className="font-bold text-slate-700">{m.senderName}</span>
                            <span className="text-slate-400">
                              ({m.senderRole}) • {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>

                          <div
                            className={`p-3 rounded-2xl text-xs leading-relaxed shadow-2xs ${
                              isAdmin
                                ? 'bg-purple-600 text-white rounded-tr-none'
                                : 'bg-white text-slate-800 border border-slate-200 rounded-tl-none'
                            }`}
                          >
                            <p className="whitespace-pre-line">{m.message}</p>

                            {m.attachments && m.attachments.length > 0 && (
                              <div className="mt-2 pt-2 border-t border-white/20 space-y-1">
                                {m.attachments.map((att, idx) => (
                                  <a
                                    key={idx}
                                    href={att.fileUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                                      isAdmin ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                                    }`}
                                  >
                                    <Paperclip className="w-3 h-3" /> {att.fileName}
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

                {/* Reply Form */}
                <form
                  onSubmit={handleSendAdminReply}
                  className="p-3 border-t border-slate-200 bg-white space-y-2 shrink-0"
                >
                  <textarea
                    rows={2}
                    placeholder="Type official reply to candidate (they will receive an in-app notification & email)..."
                    value={adminReplyText}
                    onChange={(e) => setAdminReplyText(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-1 focus:ring-purple-600 focus:outline-none"
                    required
                  />

                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      placeholder="Attachment URL (optional)..."
                      value={adminReplyAttachment}
                      onChange={(e) => setAdminReplyAttachment(e.target.value)}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-mono text-[10px]"
                    />

                    <button
                      type="submit"
                      disabled={isSendingReply || !adminReplyText.trim()}
                      className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition flex items-center gap-1 shadow-xs disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {isSendingReply ? 'Sending...' : 'Reply to User'}
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              /* Internal Notes Section */
              <div className="flex-1 flex flex-col min-h-0 p-4 space-y-4">
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-[11px]">
                  <strong>Internal Staff Notes:</strong> Notes written here are <em>never</em> shared with or visible to the user.
                </div>

                <form onSubmit={handleSaveInternalNote} className="space-y-2 shrink-0">
                  <textarea
                    rows={2}
                    placeholder="Write a private note for support colleagues..."
                    value={internalNoteText}
                    onChange={(e) => setInternalNoteText(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-1 focus:ring-purple-600 focus:outline-none"
                    required
                  />
                  <div className="text-right">
                    <button
                      type="submit"
                      disabled={isSavingNote || !internalNoteText.trim()}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold disabled:opacity-50"
                    >
                      {isSavingNote ? 'Saving...' : 'Add Private Note'}
                    </button>
                  </div>
                </form>

                <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                  {selectedTicket.internalNotes.length === 0 ? (
                    <p className="text-xs text-slate-400 italic text-center py-6">No internal notes written yet.</p>
                  ) : (
                    selectedTicket.internalNotes.map((note) => (
                      <div key={note.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-xs">
                        <div className="flex items-center justify-between text-[10px] text-slate-500 font-medium">
                          <strong className="text-slate-800">{note.staffName}</strong>
                          <span>{new Date(note.createdAt).toLocaleString()}</span>
                        </div>
                        <p className="text-slate-700 whitespace-pre-line leading-relaxed">{note.noteText}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add Support Category Modal */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateCategory}
            className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Add Support Category</h3>
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Category Name</label>
              <input
                type="text"
                placeholder="e.g. ATS Resume Optimization Issue"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Description</label>
              <textarea
                rows={2}
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="px-3 py-1.5 rounded-lg text-slate-600 font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-purple-600 text-white font-bold shadow-xs"
              >
                Save Category
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

