import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Bell,
  Check,
  CheckCheck,
  Inbox,
  Calendar,
  Eye,
  Settings,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

import { notificationService } from "../services/notificationService.js";
import { formatDate } from "../utils/format.js";
import LoadingSpinner from "../components/LoadingSpinner.jsx";
import Pagination from "../components/Pagination.jsx";
import EmptyState from "../components/EmptyState.jsx";

const NOTIFICATION_ICONS = {
  expense_added: "💸",
  group_invite: "📬",
  settlement_completed: "✅",
  settlement_request: "💰",
  member_added: "👋",
};

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all"); // 'all' | 'unread'
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 15 };
      if (filter === "unread") params.unreadOnly = "true";
      const res = await notificationService.list(params);
      setNotifications(res?.notifications || []);
      setPages(res?.pagination?.pages || 1);
      setTotal(res?.pagination?.total || 0);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load notifications");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [page, filter]);

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, read: true } : n))
      );
      toast.success("Marked as read");
    } catch (err) {
      console.error(err);
      toast.error("Failed to update notification");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      toast.success("All marked as read");
    } catch (err) {
      console.error(err);
      toast.error("Failed to mark all read");
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-semibold tracking-tight">Inbox</h1>
          <p className="text-sm text-ink-500 dark:text-ink-400">Updates and alerts from your split groups.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleMarkAllRead}
            disabled={notifications.length === 0 || !notifications.some((n) => !n.read)}
            className="btn-secondary flex items-center gap-1.5"
          >
            <CheckCheck className="h-4 w-4" /> Mark all read
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="card p-3 flex items-center justify-between">
        <div className="flex gap-1.5">
          <button
            onClick={() => {
              setFilter("all");
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
              filter === "all"
                ? "bg-ink-100 dark:bg-white/5 text-ink-900 dark:text-white"
                : "text-ink-500 hover:text-ink-800 dark:hover:text-ink-200"
            }`}
          >
            All Notifications
          </button>
          <button
            onClick={() => {
              setFilter("unread");
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
              filter === "unread"
                ? "bg-ink-100 dark:bg-white/5 text-ink-900 dark:text-white"
                : "text-ink-500 hover:text-ink-800 dark:hover:text-ink-200"
            }`}
          >
            Unread
          </button>
        </div>
        <span className="text-xs text-ink-500 pr-2">Total: {total}</span>
      </div>

      {/* List */}
      {loading ? (
        <div className="grid place-items-center py-24 text-ink-400">
          <LoadingSpinner size={28} />
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-8 w-8 text-ink-400" />}
          title="Inbox is empty"
          description={
            filter === "unread"
              ? "You don't have any unread notifications."
              : "Notifications from settlements, expenses, and groups will show up here."
          }
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <motion.div
              key={n._id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`card p-4 flex items-start gap-4 border transition ${
                !n.read
                  ? "border-brand-200 dark:border-brand-900/30 bg-brand-50/10 dark:bg-brand-950/5 shadow-glow/5"
                  : "border-ink-100 dark:border-white/5"
              }`}
            >
              <div className="text-2xl mt-0.5">
                {NOTIFICATION_ICONS[n.type] || "📢"}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-ink-900 dark:text-white leading-snug">
                    {n.title}
                  </h3>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-ink-400 flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatDate(n.createdAt)}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-ink-600 dark:text-ink-300 mt-1 leading-relaxed">
                  {n.message}
                </p>
              </div>
              {!n.read && (
                <button
                  onClick={() => handleMarkRead(n._id)}
                  className="btn-ghost !p-2 text-brand-500 hover:!bg-brand-50 dark:hover:!bg-brand-950/20"
                  title="Mark as read"
                >
                  <Check className="h-4 w-4" />
                </button>
              )}
            </motion.div>
          ))}

          {/* Pagination */}
          <div className="pt-2">
            <Pagination
              page={page}
              pages={pages}
              total={total}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}
    </div>
  );
}
