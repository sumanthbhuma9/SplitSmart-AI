import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Users, ArrowUpRight, Trash2 } from "lucide-react";
import { formatINR, initials, avatarColor } from "../utils/format.js";

export default function GroupCard({ group, onDelete }) {
  const { _id, name, members = [], totalExpenses = 0, balance = 0 } = group;
  const positive = balance >= 0;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      className="card p-5 group relative overflow-hidden"
    >
      <div className="absolute inset-x-0 -top-24 h-40 bg-gradient-mesh opacity-50 pointer-events-none" />
      <div className="flex items-start justify-between relative">
        <div>
          <p className="font-display text-lg font-semibold">{name}</p>
          <p className="text-xs text-ink-500 dark:text-ink-400 inline-flex items-center gap-1 mt-1">
            <Users className="h-3.5 w-3.5" /> {members.length} members
          </p>
        </div>
        <div className="flex items-center gap-1">
          {onDelete && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onDelete();
              }}
              className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
              title="Delete group"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <Link
            to={`/groups/${_id}`}
            className="opacity-0 group-hover:opacity-100 transition btn-ghost !px-2 !py-1"
            aria-label="Open group"
          >
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="mt-5 flex items-center -space-x-2">
        {members.slice(0, 5).map((m, i) => {
          const n = m?.name || m?.email || "U";
          return (
            <div
              key={(m?._id || n) + i}
              className={`h-8 w-8 rounded-full bg-gradient-to-br ${avatarColor(n)} text-white text-xs grid place-items-center ring-2 ring-white dark:ring-ink-900`}
              title={n}
            >
              {initials(n)}
            </div>
          );
        })}
        {members.length > 5 ? (
          <div className="h-8 w-8 rounded-full bg-ink-100 dark:bg-white/10 text-ink-700 dark:text-ink-200 text-xs grid place-items-center ring-2 ring-white dark:ring-ink-900">
            +{members.length - 5}
          </div>
        ) : null}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl bg-ink-50 dark:bg-white/5 p-3">
          <p className="text-[11px] uppercase tracking-wider text-ink-500 dark:text-ink-400">Total</p>
          <p className="font-display font-semibold mt-0.5">{formatINR(totalExpenses)}</p>
        </div>
        <div className="rounded-xl bg-ink-50 dark:bg-white/5 p-3">
          <p className="text-[11px] uppercase tracking-wider text-ink-500 dark:text-ink-400">Your balance</p>
          <p className={`font-display font-semibold mt-0.5 ${positive ? "text-emerald-500" : "text-rose-500"}`}>
            {positive ? "+" : "-"}{formatINR(Math.abs(balance))}
          </p>
        </div>
      </div>

      <Link to={`/groups/${_id}`} className="btn-secondary w-full mt-4">Open group</Link>
    </motion.div>
  );
}
