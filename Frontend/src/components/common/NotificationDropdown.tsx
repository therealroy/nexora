import React, { useState, useEffect, useRef } from 'react';
import { 
  Bell, 
  CheckCheck, 
  CheckCircle2, 
  Sparkles, 
  ShieldAlert, 
  BarChart3, 
  Info, 
  RefreshCw, 
  X,
  Inbox
} from 'lucide-react';
import { notificationsApi } from '../../api/notificationsApi';
import type { NotificationResponse } from '../../types';

export const NotificationDropdown: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'ALL' | 'UNREAD'>('ALL');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await notificationsApi.getAll();
      setNotifications(res.data || []);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();

    const handleUpdate = () => {
      fetchNotifications();
    };

    window.addEventListener('notificationsUpdated', handleUpdate);
    return () => window.removeEventListener('notificationsUpdated', handleUpdate);
  }, []);

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleMarkAsRead = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      await notificationsApi.markAsRead(id);
      setNotifications(prev =>
        prev.map(n => (n.NOTIFICATION_ID === id ? { ...n, IS_READ: true } : n))
      );
      window.dispatchEvent(new CustomEvent('notificationsUpdated'));
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationsApi.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, IS_READ: true })));
      window.dispatchEvent(new CustomEvent('notificationsUpdated'));
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
    }
  };

  const unreadCount = notifications.filter(n => !n.IS_READ).length;
  const filteredNotifications = filter === 'UNREAD'
    ? notifications.filter(n => !n.IS_READ)
    : notifications;

  const formatTimeAgo = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      if (diffMs < 0) return 'Just now';
      const diffSec = Math.floor(diffMs / 1000);
      const diffMin = Math.floor(diffSec / 60);
      const diffHour = Math.floor(diffMin / 60);
      const diffDay = Math.floor(diffHour / 24);

      if (diffSec < 60) return 'Just now';
      if (diffMin < 60) return `${diffMin}m ago`;
      if (diffHour < 24) return `${diffHour}h ago`;
      if (diffDay < 7) return `${diffDay}d ago`;
      return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const renderTypeIcon = (type: number) => {
    switch (type) {
      case 4: // ActionRequired / Security
        return (
          <div className="p-1.5 rounded-xl bg-amber-100 text-amber-600 border border-amber-200 shrink-0">
            <ShieldAlert className="w-4 h-4" />
          </div>
        );
      case 1: // HighMatchJob
        return (
          <div className="p-1.5 rounded-xl bg-emerald-100 text-emerald-600 border border-emerald-200 shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
        );
      case 2: // ApplicationSubmitted
        return (
          <div className="p-1.5 rounded-xl bg-blue-100 text-blue-600 border border-blue-200 shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        );
      case 6: // DailyReport
        return (
          <div className="p-1.5 rounded-xl bg-purple-100 text-purple-600 border border-purple-200 shrink-0">
            <BarChart3 className="w-4 h-4" />
          </div>
        );
      default:
        return (
          <div className="p-1.5 rounded-xl bg-sky-100 text-sky-600 border border-sky-200 shrink-0">
            <Info className="w-4 h-4" />
          </div>
        );
    }
  };

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) fetchNotifications();
        }}
        className={`relative rounded-xl border p-2 transition-all cursor-pointer shrink-0 ${
          isOpen
            ? 'bg-brand-50 border-brand-200 text-brand-600 shadow-sm'
            : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
        }`}
        title="Notifications"
        aria-label="Open notifications"
        aria-expanded={isOpen}
      >
        <Bell className="h-4 w-4 sm:h-5 sm:w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 w-4 sm:h-4.5 sm:w-4.5 items-center justify-center rounded-full bg-brand-600 text-[10px] font-extrabold text-white shadow-xs animate-pulse">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Floating Modern Popup */}
      {isOpen && (
        <div 
          className="fixed sm:absolute top-16 sm:top-full right-2 left-2 sm:left-auto sm:right-0 mt-2 sm:w-96 max-w-sm sm:max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl shadow-slate-900/10 z-50 overflow-hidden flex flex-col animate-scaleUp backdrop-blur-md"
          role="dialog"
          aria-label="Notification center"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2">
            <div className="flex items-center space-x-2">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <span>Notifications</span>
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-brand-100 text-brand-700">
                    {unreadCount} new
                  </span>
                )}
              </h3>
            </div>

            <div className="flex items-center space-x-1">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllAsRead}
                  className="flex items-center space-x-1 px-2 py-1 text-[11px] font-semibold text-brand-600 hover:text-brand-700 hover:bg-brand-50 rounded-lg transition-colors cursor-pointer"
                  title="Mark all notifications as read"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Mark all read</span>
                </button>
              )}

              <button
                type="button"
                onClick={fetchNotifications}
                disabled={loading}
                className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                title="Refresh notifications"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-brand-600' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                title="Close"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Quick Filter Tabs */}
          <div className="px-4 py-2 border-b border-slate-100 bg-white flex items-center justify-between text-xs font-semibold">
            <div className="flex space-x-2">
              <button
                type="button"
                onClick={() => setFilter('ALL')}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  filter === 'ALL'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                All ({notifications.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('UNREAD')}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  filter === 'UNREAD'
                    ? 'bg-brand-600 text-white'
                    : 'text-slate-500 hover:text-brand-600 hover:bg-brand-50'
                }`}
              >
                Unread ({unreadCount})
              </button>
            </div>

            <span className="text-[11px] font-normal text-slate-400">
              Esc to close
            </span>
          </div>

          {/* Notifications Scrollable List */}
          <div className="flex-1 overflow-y-auto max-h-[340px] sm:max-h-[380px] divide-y divide-slate-100">
            {loading && notifications.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                <RefreshCw className="w-5 h-5 text-brand-500 animate-spin mx-auto mb-2" />
                <span>Loading notifications...</span>
              </div>
            ) : filteredNotifications.length > 0 ? (
              filteredNotifications.map((notif) => (
                <div
                  key={notif.NOTIFICATION_ID}
                  onClick={() => !notif.IS_READ && handleMarkAsRead(notif.NOTIFICATION_ID)}
                  className={`p-3.5 flex items-start space-x-3 transition-colors cursor-pointer group ${
                    notif.IS_READ
                      ? 'bg-white hover:bg-slate-50/80 text-slate-600'
                      : 'bg-brand-50/35 hover:bg-brand-50/60 text-slate-900'
                  }`}
                >
                  {/* Type Icon */}
                  {renderTypeIcon(notif.TYPE)}

                  {/* Content */}
                  <div className="flex-1 min-w-0 pr-1">
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <h4 className={`text-xs font-bold truncate ${notif.IS_READ ? 'text-slate-700' : 'text-slate-900'}`}>
                        {notif.TITLE}
                      </h4>
                      <span className="text-[10px] text-slate-400 shrink-0 font-medium">
                        {formatTimeAgo(notif.CREATED_AT)}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {notif.MESSAGE}
                    </p>

                    <div className="flex items-center justify-between mt-1.5 pt-1">
                      <span className="text-[10px] text-slate-400">
                        {new Date(notif.CREATED_AT).toLocaleDateString(undefined, { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </span>

                      {!notif.IS_READ && (
                        <button
                          type="button"
                          onClick={(e) => handleMarkAsRead(notif.NOTIFICATION_ID, e)}
                          className="text-[10px] font-semibold text-brand-600 hover:text-brand-800 flex items-center space-x-0.5 opacity-90 group-hover:opacity-100 transition-opacity"
                          title="Mark as read"
                        >
                          <CheckCheck className="w-3 h-3" />
                          <span>Mark read</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Unread dot indicator */}
                  {!notif.IS_READ && (
                    <span 
                      className="w-2 h-2 rounded-full bg-brand-600 shrink-0 mt-1 shadow-xs" 
                      title="Unread"
                    />
                  )}
                </div>
              ))
            ) : (
              <div className="py-12 px-4 text-center">
                <div className="w-10 h-10 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-2.5">
                  <Inbox className="w-5 h-5" />
                </div>
                <h4 className="text-xs font-bold text-slate-800">
                  {filter === 'UNREAD' ? 'No unread notifications' : 'No notifications'}
                </h4>
                <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-0.5">
                  {filter === 'UNREAD'
                    ? "You've read all recent activity alerts."
                    : 'System alerts and application updates will appear here.'}
                </p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between text-[11px] text-slate-500">
            <span>
              {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}` : "All caught up"}
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

