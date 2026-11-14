/**
 * Notification Bell Component
 * Clean notification dropdown in navbar with unread badge
 */

import { useState, useEffect, useRef } from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { notificationService, type Notification } from '../services/notification.service';
import { Button } from './ui';
import { formatRelativeTime } from '../utils/date';
import { showSuccessToast, showErrorToast, showInfoToast } from '../utils/toast';
import { useSocketEvent } from '../context/SocketContext';
import { alertNewOrder } from '../utils/notificationAlert';
import { useAuth } from '../context/AuthContext';

// Roles that need an active tune + vibration alert — they must act quickly
// when a new order comes in (vs. buyers, who just get a visual/toast update).
const ALERT_ROLES = new Set(['supervisor', 'delivery']);

export function NotificationBell() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Real-time notification receiver via Socket.IO
  useSocketEvent<Notification>('notification:new', (newNotification) => {
    if (!newNotification) return;
    setUnreadCount((prev) => prev + 1);
    setNotifications((prev) => [
      newNotification,
      ...prev.filter((n) => n.id !== newNotification.id),
    ]);
    showInfoToast(`🔔 ${newNotification.title}: ${newNotification.message}`);

    if (user?.role && ALERT_ROLES.has(user.role)) {
      alertNewOrder();
    }
  });

  // Fetch unread count on mount
  useEffect(() => {
    fetchUnreadCount();
    
    // Poll for new notifications every 60 seconds as a fallback
    const interval = setInterval(fetchUnreadCount, 60000);
    return () => clearInterval(interval);
  }, []);

  // Fetch notifications when dropdown opens
  useEffect(() => {
    if (isOpen) {
      fetchNotifications();
    }
  }, [isOpen]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  const fetchUnreadCount = async () => {
    try {
      const response = await notificationService.getUnreadCount();
      setUnreadCount(response.data.count);
    } catch (error) {
      console.error('Failed to fetch unread count:', error);
    }
  };

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const response = await notificationService.getNotifications({
        limit: 10,
        unreadOnly: false,
      });
      setNotifications(response.data.notifications);
    } catch (error) {
      showErrorToast('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications(prev =>
        prev.map(n => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n))
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      showErrorToast('Failed to mark as read');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications(prev =>
        prev.map(n => ({ ...n, readAt: new Date().toISOString() }))
      );
      setUnreadCount(0);
      showSuccessToast('All notifications marked as read');
    } catch (error) {
      showErrorToast('Failed to mark all as read');
    }
  };

  const getNotificationIcon = (_type: string) => {
    // You can customize icons based on notification type
    return '📦';
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={isOpen}
        className="relative grid h-11 w-11 place-items-center rounded-ctl hover:bg-sunk transition-colors"
      >
        <Bell className="w-5 h-5 text-ink-2" />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 w-5 h-5 bg-bad text-white text-xs font-bold rounded-full flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-x-3 top-[4.25rem] sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96 bg-surface rounded-card shadow-soft border border-line overflow-hidden z-50"
          >
            {/* Header */}
            <div className="p-4 border-b border-line flex items-center justify-between bg-paper">
              <div>
                <h3 className="font-semibold text-ink">Notifications</h3>
                {unreadCount > 0 && (
                  <p className="text-xs text-ink-2">{unreadCount} unread</p>
                )}
              </div>
              {unreadCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleMarkAllAsRead}
                  className="text-xs"
                >
                  <CheckCheck className="w-4 h-4" />
                  Mark all read
                </Button>
              )}
            </div>

            {/* Notifications List */}
            <div className="max-h-96 overflow-y-auto">
              {loading ? (
                <div className="p-8 text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-forest mx-auto"></div>
                  <p className="text-sm text-ink-2 mt-2">Loading...</p>
                </div>
              ) : notifications.length === 0 ? (
                <div className="p-8 text-center">
                  <Bell className="w-12 h-12 text-ink-3 mx-auto mb-2" />
                  <p className="text-sm text-ink-2">No notifications</p>
                </div>
              ) : (
                notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`p-4 border-b border-line hover:bg-paper transition-colors ${
                      !notification.readAt ? 'bg-forest-tint' : ''
                    }`}
                  >
                    <div className="flex gap-3">
                      <div className="flex-shrink-0 text-2xl">
                        {getNotificationIcon(notification.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-semibold text-ink">
                            {notification.title}
                          </h4>
                          {!notification.readAt && (
                            <button
                              onClick={() => handleMarkAsRead(notification.id)}
                              className="flex-shrink-0 p-1 hover:bg-line rounded transition-colors"
                              title="Mark as read"
                            >
                              <X className="w-3 h-3 text-ink-2" />
                            </button>
                          )}
                        </div>
                        <p className="text-sm text-ink-2 mt-1">{notification.message}</p>
                        <p className="text-xs text-ink-3 mt-2">
                          {formatRelativeTime(notification.createdAt)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            {notifications.length > 0 && (
              <div className="p-3 border-t border-line bg-paper text-center">
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-sm text-forest hover:text-forest-2 font-semibold"
                >
                  Close
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
