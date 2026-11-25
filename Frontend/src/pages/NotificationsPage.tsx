import React, { useState, useEffect } from 'react';
import {
  Bell,
  CheckCircle2,
  AlertCircle,
  Info,
  RefreshCw,
  CheckCheck,
  ShieldAlert,
  Sparkles,
  BarChart3,
  ExternalLink
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { notificationsApi } from '../api/notificationsApi';
import type { NotificationResponse } from '../types';

export const NotificationsPage: React.FC = () => {
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'ALL' | 'UNREAD'>('ALL');

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await notificationsApi.getAll();
      setNotifications(res.data || []);
      // notify components of current state
      window.dispatchEvent(new CustomEvent('notificationsUpdated'));
    } catch (err: any) {
      setError(err?.message || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationsApi.markAsRead(id);
      setNotifications(prev => prev.map(n => (n.NOTIFICATION_ID === id ? { ...n, IS_READ: true } : n)));
      window.dispatchEvent(new CustomEvent('notificationsUpdated'));
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationsApi.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, IS_READ: true })));
      window.dispatchEvent(new CustomEvent('notificationsUpdated'));
    } catch (err: any) {
      console.error(err);
    }
  };

  const unreadCount = notifications.filter(n => !n.IS_READ).length;
  const filteredNotifications = filter === 'UNREAD' 
    ? notifications.filter(n => !n.IS_READ) 
    : notifications;

  const renderTypeIcon = (type: number) => {
    switch (type) {
      case 4: // ActionRequired
        return (
          <div className="p-2 rounded-xl bg-amber-100 text-amber-600 border border-amber-200">
            <ShieldAlert className="w-5 h-5" />
          </div>
        );
      case 1: // HighMatchJob
        return (
          <div className="p-2 rounded-xl bg-emerald-100 text-emerald-600 border border-emerald-200">
            <Sparkles className="w-5 h-5" />
          </div>
        );
      case 2: // ApplicationSubmitted
        return (
          <div className="p-2 rounded-xl bg-blue-100 text-blue-600 border border-blue-200">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        );
      case 6: // DailyReport
        return (
          <div className="p-2 rounded-xl bg-purple-100 text-purple-600 border border-purple-200">
            <BarChart3 className="w-5 h-5" />
          </div>
        );
      default:
        return (
          <div className="p-2 rounded-xl bg-sky-100 text-sky-600 border border-sky-200">
            <Info className="w-5 h-5" />
          </div>
        );
    }
  };

  const renderTypeBadge = (type: number) => {
    switch (type) {
      case 4:
        return <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-semibold tracking-wide uppercase">Security Action</span>;
      case 1:
        return <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-semibold tracking-wide uppercase">High Match</span>;
      case 2:
        return <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 text-[10px] font-semibold tracking-wide uppercase">Application</span>;
      case 6:
        return <span className="px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 text-[10px] font-semibold tracking-wide uppercase">Daily Sync</span>;
      default:
        return <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 text-[10px] font-semibold tracking-wide uppercase">System Alert</span>;
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-brand-600 via-sky-600 to-cyan-600 p-6 rounded-2xl text-white shadow-md">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-sky-100 mb-1">
            <Bell className="w-4 h-4" />
            <span>Alerts & Telemetry Center</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            System Notifications
          </h1>
          <p className="text-sm text-sky-100 mt-1">
            Telemetry alerts, application state updates, security challenges, and daily intelligence summaries.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllAsRead}
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold backdrop-blur-sm transition-all flex items-center gap-1.5 cursor-pointer shadow-xs border border-white/20"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Mark All Read</span>
            </button>
          )}

          <button
            onClick={fetchNotifications}
            className="p-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer border border-white/20"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filter Tabs & Unread Counter */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filter === 'ALL'
                ? 'bg-brand-50 text-brand-700 border border-brand-200'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            All ({notifications.length})
          </button>

          <button
            onClick={() => setFilter('UNREAD')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filter === 'UNREAD'
                ? 'bg-brand-50 text-brand-700 border border-brand-200'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            Unread ({unreadCount})
          </button>
        </div>

        {unreadCount > 0 && (
          <span className="text-xs text-brand-600 font-semibold bg-brand-50 border border-brand-200 px-2.5 py-1 rounded-full">
            {unreadCount} unread alert{unreadCount > 1 ? 's' : ''}
          </span>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          {error}
        </div>
      )}

      {/* Notifications List */}
      <div className="space-y-3">
        {loading ? (
          <div className="py-16 flex justify-center bg-white rounded-2xl border border-slate-200">
            <div className="w-8 h-8 border-4 border-brand-500/20 border-t-brand-600 rounded-full animate-spin" />
          </div>
        ) : filteredNotifications.length > 0 ? (
          filteredNotifications.map((n) => (
            <div
              key={n.NOTIFICATION_ID}
              className={`p-5 rounded-2xl border transition-all flex items-start justify-between gap-4 shadow-xs ${
                n.IS_READ
                  ? 'bg-white border-slate-200 opacity-80'
                  : 'bg-white border-brand-300 ring-1 ring-brand-100'
              }`}
            >
              <div className="flex items-start space-x-3.5 flex-1 min-w-0">
                {renderTypeIcon(n.TYPE)}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="text-sm font-bold text-slate-900">{n.TITLE}</span>
                    {renderTypeBadge(n.TYPE)}
                    {!n.IS_READ && (
                      <span className="h-2 w-2 rounded-full bg-brand-600" title="Unread" />
                    )}
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed break-words">{n.MESSAGE}</p>

                  <div className="flex items-center gap-3 mt-2.5 text-[11px] text-slate-400">
                    <span>{new Date(n.CREATED_AT).toLocaleString()}</span>
                    {n.TYPE === 4 && (
                      <Link
                        to="/action-required"
                        className="text-amber-600 hover:text-amber-700 font-medium inline-flex items-center gap-1"
                      >
                        <span>Open Action Queue</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>

              {!n.IS_READ && (
                <button
                  onClick={() => handleMarkAsRead(n.NOTIFICATION_ID)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200 transition-colors text-xs font-medium flex items-center gap-1 cursor-pointer shrink-0"
                  title="Mark as Read"
                >
                  <CheckCheck className="w-3.5 h-3.5 text-slate-500" />
                  <span className="hidden sm:inline">Mark Read</span>
                </button>
              )}
            </div>
          ))
        ) : (
          <div className="py-16 text-center text-slate-500 bg-white rounded-2xl border border-slate-200 p-8 shadow-xs">
            <div className="mx-auto w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
              <Bell className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-slate-800">No Notifications</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              {filter === 'UNREAD' 
                ? 'All alerts have been reviewed and marked as read.' 
                : 'No telemetry alerts or notifications logged at this time.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
