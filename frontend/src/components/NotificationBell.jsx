import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, Check, CheckCheck, X } from "lucide-react";
import { notificationService } from "../services/notificationService.js";
import { formatDate } from "../utils/format.js";

const NOTIFICATION_ICONS = {
  expense_added: "💸",
  group_invite: "📬",
  settlement_completed: "✅",
  settlement_request: "💰",
  member_added: "👋",
};

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const ref = useRef(null);

  // Fetch unread count periodically
  useEffect(() => {
    const fetchCount = () => {
      notificationService.unreadCount()
        .then((res) => setUnreadCount(res.count || 0))
        .catch(() => {});
    };
    fetchCount();
    const interval = setInterval(fetchCount, 30000); // Every 30s
    return () => clearInterval(interval);
  }, []);

  // Fetch notifications when dropdown opens
  useEffect(() => {
    if (open) {
      setLoading(true);
      notificationService.list({ limit: 10 })
        .then((res) => setNotifications(res.notifications || []))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [open]);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleMarkRead = async (id, e) => {
    if (e) e.stopPropagation(); // Prevent dropdown from closing
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      console.error("Failed to mark notification as read:", err);
    }
  };

  const handleMarkAllRead = async (e) => {
    if (e) e.stopPropagation(); // Prevent dropdown from closing
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error("Failed to mark all as read:", err);
    }
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative h-9 w-9 rounded-xl border border-ink-200 dark:border-white/10 bg-white dark:bg-ink-900/60 hover:bg-ink-50 dark:hover:bg-white/5 transition flex items-center justify-center"
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </motion.span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-12 w-80 max-h-96 card p-0 overflow-hidden z-50 shadow-xl"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-ink-100 dark:border-white/5">
              <p className="text-sm font-semibold">Notifications</p>
              {unreadCount > 0 && (
                <button
                  onClick={(e) => handleMarkAllRead(e)}
                  className="text-[11px] text-brand-500 hover:underline flex items-center gap-1"
                >
                  <CheckCheck className="h-3 w-3" /> Mark all read
                </button>
              )}
            </div>

            <div className="overflow-y-auto max-h-72">
              {loading ? (
                <div className="py-8 text-center text-ink-400 text-sm">Loading…</div>
              ) : notifications.length === 0 ? (
                <div className="py-8 text-center text-ink-400 text-sm">
                  No notifications yet
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n._id}
                    className={`flex items-start gap-3 px-4 py-3 border-b border-ink-50 dark:border-white/5 transition hover:bg-ink-50/60 dark:hover:bg-white/5 ${
                      !n.read ? "bg-brand-50/30 dark:bg-brand-900/10" : ""
                    }`}
                  >
                    <span className="text-lg mt-0.5">
                      {NOTIFICATION_ICONS[n.type] || "📢"}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium leading-tight">{n.title}</p>
                      <p className="text-xs text-ink-500 dark:text-ink-400 mt-0.5 truncate">
                        {n.message}
                      </p>
                      <p className="text-[10px] text-ink-400 mt-1">
                        {formatDate(n.createdAt)}
                      </p>
                    </div>
                    {!n.read && (
                      <button
                      onClick={(e) => handleMarkRead(n._id, e)}
                        className="mt-1 p-1 rounded-lg hover:bg-ink-100 dark:hover:bg-white/10 text-ink-400"
                        title="Mark as read"
                      >
                        <Check className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
