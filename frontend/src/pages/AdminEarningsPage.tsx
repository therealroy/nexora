import React, { useEffect, useState, useMemo } from 'react';
import {
  DollarSign,
  TrendingUp,
  Download,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertCircle,
  FolderKanban,
  GraduationCap,
  MessagesSquare,
  Users,
  RefreshCw,
  ExternalLink,
  Receipt,
  Eye,
  X,
  CreditCard,
  Calendar,
  Sparkles,
  ArrowUpRight
} from 'lucide-react';
import { earningsApi } from '../api/earningsApi';
import type {
  AdminEarningSummary,
  AdminTransaction,
  AdminTransactionQuery
} from '../api/earningsApi';

export const AdminEarningsPage: React.FC = () => {
  const [summary, setSummary] = useState<AdminEarningSummary | null>(null);
  const [transactions, setTransactions] = useState<AdminTransaction[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [exporting, setExporting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [datePreset, setDatePreset] = useState<string>('all');

  // Selected Transaction for receipt modal
  const [selectedTx, setSelectedTx] = useState<AdminTransaction | null>(null);

  const fetchEarningsData = async () => {
    try {
      setLoading(true);
      setError(null);

      const query: AdminTransactionQuery = {
        search: search.trim() || undefined,
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        status: selectedStatus !== 'all' ? selectedStatus : undefined,
        datePreset: datePreset !== 'all' ? datePreset : undefined,
        pageSize: 100
      };

      const [summaryRes, txRes] = await Promise.all([
        earningsApi.getSummary(),
        earningsApi.getTransactions(query)
      ]);

      setSummary(summaryRes);
      setTransactions(txRes.transactions);
    } catch (err: any) {
      console.error('Failed to load earnings data:', err);
      setError(err?.response?.data?.message || err.message || 'Failed to fetch revenue analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEarningsData();
  }, [selectedCategory, selectedStatus, datePreset]);

  // Debounced search trigger
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEarningsData();
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      const query: AdminTransactionQuery = {
        search: search.trim() || undefined,
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        status: selectedStatus !== 'all' ? selectedStatus : undefined,
        datePreset: datePreset !== 'all' ? datePreset : undefined,
      };
      await earningsApi.downloadCsv(query);
    } catch (err: any) {
      alert('Failed to download CSV: ' + (err.message || 'Unknown error'));
    } finally {
      setExporting(false);
    }
  };

  // Helper formatters
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateStr;
    }
  };

  const getCategoryBadge = (category: string) => {
    switch (category) {
      case 'Projects & Products':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <FolderKanban className="w-3.5 h-3.5 text-blue-600" />
            Projects & Products
          </span>
        );
      case 'Job Preparation & Study Notes':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <GraduationCap className="w-3.5 h-3.5 text-emerald-600" />
            Job Preparation & Notes
          </span>
        );
      case 'Interview Experience':
      case 'Interview Question Set':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            <MessagesSquare className="w-3.5 h-3.5 text-purple-600" />
            {category}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            {category}
          </span>
        );
    }
  };

  const getStatusBadge = (status: string) => {
    const s = (status || '').toUpperCase();
    if (s === 'SUCCESS') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          Paid
        </span>
      );
    } else if (s === 'PENDING') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
          <Clock className="w-3.5 h-3.5 text-amber-600" />
          Pending
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800 border border-red-200">
          <AlertCircle className="w-3.5 h-3.5 text-red-600" />
          Failed
        </span>
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
          <Sparkles className="w-7 h-7 text-purple-600" />
          <span>Platform Earnings & Transactions</span>
        </h1>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchEarningsData}
            disabled={loading}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 active:bg-slate-100 text-slate-700 font-semibold text-sm transition-all shadow-2xs cursor-pointer disabled:opacity-50"
            title="Refresh earnings"
          >
            <RefreshCw className={`w-4 h-4 text-purple-600 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={handleExportCsv}
            disabled={exporting || transactions.length === 0}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 active:bg-purple-800 text-white font-semibold text-sm shadow-sm transition-all cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
          </button>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <p className="text-sm font-medium">{error}</p>
          </div>
          <button
            onClick={fetchEarningsData}
            className="text-xs font-semibold underline text-red-800 hover:text-red-900"
          >
            Retry
          </button>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Gross Revenue */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs hover:border-purple-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Gross Revenue
            </span>
            <div className="p-2.5 rounded-xl bg-purple-50 text-purple-600 border border-purple-100">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold text-slate-900">
              {summary ? formatCurrency(summary.totalRevenue) : '₹0'}
            </h3>
            <p className="mt-1 text-xs text-slate-500 flex items-center gap-1">
              <span className="font-semibold text-emerald-600">
                {summary ? formatCurrency(summary.thisMonthRevenue) : '₹0'}
              </span>{' '}
              earned this month
            </p>
          </div>
        </div>

        {/* Projects & Products Revenue */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs hover:border-blue-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Projects & Products
            </span>
            <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
              <FolderKanban className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold text-slate-900">
              {summary ? formatCurrency(summary.projectRevenue) : '₹0'}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              From enterprise & academic code downloads
            </p>
          </div>
        </div>

        {/* Study Notes & Job Prep */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs hover:border-emerald-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Preparation & Notes
            </span>
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
              <GraduationCap className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold text-slate-900">
              {summary ? formatCurrency(summary.preparationRevenue) : '₹0'}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              From interview notes & company roadmap packages
            </p>
          </div>
        </div>

        {/* Interview Experiences & Users */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs hover:border-indigo-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Interviews & Questions
            </span>
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
              <MessagesSquare className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold text-slate-900">
              {summary ? formatCurrency(summary.interviewRevenue) : '₹0'}
            </h3>
            <p className="mt-1 text-xs text-slate-500 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-indigo-600" />
              <span className="font-semibold text-slate-700">
                {summary?.uniquePayingUsers ?? 0}
              </span>{' '}
              unique paying customers
            </p>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by User Name, Email, Order ID, or Item Title..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600 transition-all placeholder:text-slate-400"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Quick Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Category Dropdown */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 text-xs font-semibold rounded-xl bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 focus:outline-hidden focus:border-purple-600 cursor-pointer"
            >
              <option value="all">All Product Categories</option>
              <option value="Projects & Products">Projects & Products</option>
              <option value="Job Preparation & Study Notes">Job Preparation & Notes</option>
              <option value="Interview Experience">Interview Experience</option>
              <option value="Interview Question Set">Interview Question Set</option>
            </select>

            {/* Status Dropdown */}
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-2 text-xs font-semibold rounded-xl bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 focus:outline-hidden focus:border-purple-600 cursor-pointer"
            >
              <option value="all">All Payment Statuses</option>
              <option value="SUCCESS">Paid (Success)</option>
              <option value="PENDING">Pending</option>
              <option value="FAILED">Failed</option>
            </select>

            {/* Date Preset Dropdown */}
            <select
              value={datePreset}
              onChange={(e) => setDatePreset(e.target.value)}
              className="px-3 py-2 text-xs font-semibold rounded-xl bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 focus:outline-hidden focus:border-purple-600 cursor-pointer"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="week">Past 7 Days</option>
              <option value="month">This Month</option>
            </select>
          </div>
        </div>

        {/* Quick category pill tags */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100 text-xs">
          <span className="text-slate-400 font-medium mr-1 flex items-center gap-1">
            <Filter className="w-3 h-3" /> Quick Filter:
          </span>
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-purple-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Products ({summary?.totalTransactions ?? 0})
          </button>
          <button
            onClick={() => setSelectedCategory('Projects & Products')}
            className={`px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer ${
              selectedCategory === 'Projects & Products'
                ? 'bg-blue-600 text-white'
                : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
            }`}
          >
            Projects
          </button>
          <button
            onClick={() => setSelectedCategory('Job Preparation & Study Notes')}
            className={`px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer ${
              selectedCategory === 'Job Preparation & Study Notes'
                ? 'bg-emerald-600 text-white'
                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
            }`}
          >
            Notes & Prep
          </button>
          <button
            onClick={() => setSelectedCategory('Interview Experience')}
            className={`px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer ${
              selectedCategory === 'Interview Experience'
                ? 'bg-purple-600 text-white'
                : 'bg-purple-50 text-purple-700 hover:bg-purple-100'
            }`}
          >
            Interview Experiences
          </button>
        </div>
      </div>

      {/* Transactions Ledger Table */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-purple-600" />
              Transactions Audit Ledger
            </h2>
            <p className="text-xs text-slate-500">
              Showing {transactions.length} record{transactions.length === 1 ? '' : 's'} with customer details & payment references
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-mono">
            Gateway: Cashfree / Razorpay (INR)
          </span>
        </div>

        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-slate-400">
            <RefreshCw className="w-8 h-8 animate-spin text-purple-600 mb-3" />
            <p className="text-sm font-medium text-slate-600">Loading verified transactions...</p>
          </div>
        ) : transactions.length === 0 ? (
          <div className="py-16 text-center text-slate-500">
            <Receipt className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-base font-semibold text-slate-700">No transactions match your search</p>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              Try adjusting your category, status, or search filters to find the transaction you're looking for.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  <th className="py-3 px-4">Customer / User Name</th>
                  <th className="py-3 px-4">Order ID & Reference</th>
                  <th className="py-3 px-4">Purchased Item</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {transactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="hover:bg-purple-50/40 transition-colors group"
                  >
                    {/* User Name & Email */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 text-white font-bold flex items-center justify-center text-xs shrink-0 shadow-xs">
                          {tx.userName
                            ? tx.userName.trim().charAt(0).toUpperCase()
                            : 'U'}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 group-hover:text-purple-700 transition-colors">
                            {tx.userName || 'Anonymous User'}
                          </p>
                          <p className="text-[11px] text-slate-400 font-mono">
                            {tx.userEmail || tx.userId || 'No email attached'}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Order ID & Transaction Reference */}
                    <td className="py-3.5 px-4 font-mono text-[11px]">
                      <div className="text-slate-900 font-semibold">{tx.orderId}</div>
                      <div className="text-slate-400 text-[10px] truncate max-w-[140px]" title={tx.transactionId}>
                        Ref: {tx.transactionId || 'N/A'}
                      </div>
                    </td>

                    {/* Purchased Item Title */}
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="font-semibold text-slate-900 truncate" title={tx.itemTitle}>
                        {tx.itemTitle}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Gateway: <span className="font-medium text-slate-600">{tx.paymentGateway}</span>
                      </p>
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4">
                      {getCategoryBadge(tx.itemCategory)}
                    </td>

                    {/* Amount */}
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-slate-900 text-sm">
                        {formatCurrency(tx.amount)}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4">
                      {getStatusBadge(tx.paymentStatus)}
                    </td>

                    {/* Date */}
                    <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                      {formatDate(tx.createdAt)}
                    </td>

                    {/* Action button */}
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => setSelectedTx(tx)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-purple-700 hover:text-purple-900 bg-purple-50 hover:bg-purple-100 transition-all cursor-pointer border border-purple-200"
                        title="View digital invoice receipt"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Receipt
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Digital Receipt Modal */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-purple-700 to-indigo-700 p-5 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-white/20 rounded-xl backdrop-blur-md">
                  <Receipt className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-base leading-tight">Payment Receipt</h3>
                  <p className="text-xs text-purple-200 font-mono mt-0.5">
                    Order #{selectedTx.orderId}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedTx(null)}
                className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/20 transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 text-xs text-slate-600">
              {/* Status and Amount Banner */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                    Amount Paid
                  </span>
                  <span className="text-2xl font-extrabold text-slate-900">
                    {formatCurrency(selectedTx.amount)}
                  </span>
                </div>
                <div>{getStatusBadge(selectedTx.paymentStatus)}</div>
              </div>

              {/* Customer Info Card */}
              <div className="p-3.5 rounded-xl border border-slate-200 space-y-2">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Customer Information
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-purple-100 text-purple-700 font-bold flex items-center justify-center text-sm">
                    {selectedTx.userName ? selectedTx.userName.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 text-sm">
                      {selectedTx.userName || 'Anonymous User'}
                    </p>
                    <p className="text-slate-500 font-mono">{selectedTx.userEmail || 'No email'}</p>
                    {selectedTx.userPhone && (
                      <p className="text-[11px] text-slate-400">Phone: {selectedTx.userPhone}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Purchase Details */}
              <div className="p-3.5 rounded-xl border border-slate-200 space-y-2">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Purchased Item
                </p>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900">{selectedTx.itemTitle}</p>
                    <div className="mt-1">{getCategoryBadge(selectedTx.itemCategory)}</div>
                  </div>
                  <span className="font-bold text-slate-900 text-sm">
                    {formatCurrency(selectedTx.amount)}
                  </span>
                </div>
              </div>

              {/* Technical / Gateway Metadata */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5 font-mono text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-400">Payment Gateway:</span>
                  <span className="text-slate-700 font-semibold">{selectedTx.paymentGateway}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Transaction Ref:</span>
                  <span className="text-slate-700 font-semibold truncate max-w-[180px]">
                    {selectedTx.transactionId || 'None'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Timestamp:</span>
                  <span className="text-slate-700">{formatDate(selectedTx.createdAt)}</span>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                onClick={() => setSelectedTx(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200 transition-all cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
