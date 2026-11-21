import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Search, 
  RefreshCw, 
  FileSpreadsheet, 
  Trash2, 
  UserX, 
  UserCheck, 
  CheckCircle2, 
  AlertCircle, 
  X,
  Phone,
  MapPin,
  Briefcase
} from 'lucide-react';
import { adminApi } from '../api/adminApi';
import type { AdminUserResponse } from '../types';

export const AdminUsersPage: React.FC = () => {
  const [users, setUsers] = useState<AdminUserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [search, setSearch] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminApi.getUsers(search || undefined);
      setUsers(res.data || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch platform users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleToggleStatus = async (user: AdminUserResponse) => {
    const isCurrentlyActive = user.STATUS === 'Active';
    const targetStatus = !isCurrentlyActive;
    const targetStatusText = targetStatus ? 'Active' : 'Inactive';

    try {
      setActionLoadingId(user.USER_ID);
      await adminApi.toggleUserStatus(user.USER_ID, targetStatus);
      
      // Dynamic optimistic UI update
      setUsers(prev =>
        prev.map(u => (u.USER_ID === user.USER_ID ? { ...u, STATUS: targetStatusText } : u))
      );

      setNotification({
        type: 'success',
        message: `Candidate ${user.EMAIL} status updated to ${targetStatusText}.`
      });
    } catch (err: any) {
      setNotification({
        type: 'error',
        message: err?.response?.data?.message || err?.message || 'Failed to update user status.'
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeleteUser = async (user: AdminUserResponse) => {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete candidate "${user.EMAIL}"?\n\nThis will remove their profile data, resume records, and application history. This action cannot be undone.`
    );
    if (!confirmed) return;

    try {
      setActionLoadingId(user.USER_ID);
      await adminApi.deleteUser(user.USER_ID);

      // Dynamic real-time state removal
      setUsers(prev => prev.filter(u => u.USER_ID !== user.USER_ID));

      setNotification({
        type: 'success',
        message: `Candidate "${user.EMAIL}" deleted successfully.`
      });
    } catch (err: any) {
      setNotification({
        type: 'error',
        message: err?.response?.data?.message || err?.message || 'Failed to delete user.'
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleExportExcel = () => {
    if (!users || users.length === 0) {
      alert('No user records available to export.');
      return;
    }

    try {
      // Excel-compatible CSV format with UTF-8 BOM
      const headers = [
        'User ID',
        'Email Address',
        'Full Name',
        'Phone Number',
        'Location',
        'Experience (Years)',
        'Total Applications',
        'Account Status',
        'Registration Date'
      ];

      const rows = users.map((u) => [
        u.USER_ID,
        `"${(u.EMAIL || '').replace(/"/g, '""')}"`,
        `"${(u.FULL_NAME || 'N/A').replace(/"/g, '""')}"`,
        `"${(u.PHONE || 'Not Specified').replace(/"/g, '""')}"`,
        `"${(u.LOCATION || 'Not Specified').replace(/"/g, '""')}"`,
        u.EXPERIENCE_YEARS ?? 0,
        u.TOTAL_APPLICATIONS ?? 0,
        `"${u.STATUS || 'Active'}"`,
        `"${u.CREATED_AT ? new Date(u.CREATED_AT).toLocaleDateString() : 'N/A'}"`
      ]);

      const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      link.setAttribute('href', url);
      link.setAttribute('download', `NEXORA_Registered_Candidates_${dateStr}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setNotification({
        type: 'success',
        message: `Successfully exported ${users.length} candidate records to Excel (.csv)!`
      });
    } catch (err: any) {
      alert('Failed to generate export file: ' + (err?.message || 'Unknown error'));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header: Clean title with Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
          <Users className="w-7 h-7 text-purple-600" />
          <span>Registered Candidates</span>
        </h1>

        <div className="flex items-center flex-wrap gap-2.5 self-start sm:self-auto">
          {/* Download Excel Button */}
          <button
            onClick={handleExportExcel}
            disabled={loading || users.length === 0}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-800 font-semibold text-sm transition-all shadow-2xs active:scale-98 disabled:opacity-50 cursor-pointer"
            title="Download candidate records in Excel format"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Download Excel</span>
          </button>

          {/* Refresh Button */}
          <button
            onClick={fetchUsers}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 active:bg-slate-100 text-slate-700 font-semibold text-sm transition-all shadow-2xs cursor-pointer"
            title="Refresh candidates"
          >
            <RefreshCw className={`w-4 h-4 text-purple-600 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Notifications Banner */}
      {notification && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between text-sm transition-all animate-fadeIn ${
            notification.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center space-x-2.5">
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <span className="font-medium">{notification.message}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center space-x-2">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Search Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          fetchUsers();
        }}
        className="flex gap-3"
      >
        <div className="relative flex-1">
          <Search className="w-5 h-5 absolute left-4 top-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search candidate by email or name..."
            className="w-full pl-12 pr-4 py-3 rounded-xl bg-white border border-slate-200 text-slate-900 text-sm focus:outline-hidden focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500 shadow-2xs font-medium"
          />
        </div>
        <button
          type="submit"
          className="px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 font-semibold text-white text-sm transition-all shadow-sm active:scale-98 cursor-pointer"
        >
          Filter
        </button>
      </form>

      {/* Users Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                <th className="py-4 px-4">Email & Name</th>
                <th className="py-4 px-4">Phone Number</th>
                <th className="py-4 px-4">Location</th>
                <th className="py-4 px-4">Experience</th>
                <th className="py-4 px-4">Applications</th>
                <th className="py-4 px-4">Status</th>
                <th className="py-4 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <RefreshCw className="w-6 h-6 text-purple-600 animate-spin mx-auto mb-2" />
                    <p className="text-xs text-slate-500">Loading candidate records...</p>
                  </td>
                </tr>
              ) : users.length > 0 ? (
                users.map((u) => {
                  const isActive = u.STATUS === 'Active';
                  const isBusy = actionLoadingId === u.USER_ID;

                  return (
                    <tr key={u.USER_ID} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-4">
                        <div className="font-semibold text-slate-900">{u.EMAIL}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{u.FULL_NAME || 'N/A'}</div>
                      </td>

                      <td className="py-4 px-4 text-xs text-slate-600 font-mono">
                        {u.PHONE && u.PHONE !== 'Not Specified' ? (
                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{u.PHONE}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400">Not Specified</span>
                        )}
                      </td>

                      <td className="py-4 px-4 text-xs text-slate-600">
                        {u.LOCATION && u.LOCATION !== 'Not Specified' ? (
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            <span>{u.LOCATION}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400">Not Specified</span>
                        )}
                      </td>

                      <td className="py-4 px-4 text-xs text-slate-600">
                        {u.EXPERIENCE_YEARS ?? 0} Years
                      </td>

                      <td className="py-4 px-4 text-xs font-bold text-sky-600">
                        {u.TOTAL_APPLICATIONS ?? 0}
                      </td>

                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                          <span>{u.STATUS}</span>
                        </span>
                      </td>

                      <td className="py-4 px-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          {/* Toggle Active / Inactive Button */}
                          <button
                            onClick={() => handleToggleStatus(u)}
                            disabled={isBusy}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer border ${
                              isActive
                                ? 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200'
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                            } disabled:opacity-50`}
                            title={isActive ? 'Deactivate candidate account' : 'Activate candidate account'}
                          >
                            {isActive ? (
                              <>
                                <UserX className="w-3.5 h-3.5 text-amber-600" />
                                <span>Deactivate</span>
                              </>
                            ) : (
                              <>
                                <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Activate</span>
                              </>
                            )}
                          </button>

                          {/* Delete User Button */}
                          <button
                            onClick={() => handleDeleteUser(u)}
                            disabled={isBusy}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold flex items-center space-x-1 transition-all border border-rose-200 cursor-pointer disabled:opacity-50"
                            title="Permanently delete candidate account"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500 text-sm">
                    No candidate records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
