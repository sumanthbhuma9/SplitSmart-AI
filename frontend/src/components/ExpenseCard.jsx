import { motion } from "framer-motion";
import { Trash2, Pencil } from "lucide-react";
import CategoryBadge from "./CategoryBadge.jsx";
import { formatINR, formatDate } from "../utils/format.js";

export default function ExpenseCard({ expense, onEdit, onDelete }) {
  const { description, amount, category, paidBy, date, status } = expense;
  const displayStatus = description?.toLowerCase().startsWith("settle:") ? "Settled" : status;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      className="card p-4 flex items-center gap-4"
    >
      <div className="h-11 w-11 rounded-xl bg-gradient-brand text-white grid place-items-center font-semibold">
        {description?.[0]?.toUpperCase() || "•"}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-medium truncate">{description}</p>
          <CategoryBadge category={category} />
        </div>
        <p className="text-xs text-ink-500 dark:text-ink-400 mt-0.5">
          Paid by <span className="font-medium text-ink-700 dark:text-ink-200">{paidBy}</span> · {formatDate(date)}
        </p>
      </div>
      <div className="text-right">
        <p className="font-display font-semibold">{formatINR(amount)}</p>
        {displayStatus ? (
          <span className={`text-[11px] ${displayStatus === "Settled" ? "text-emerald-500" : "text-amber-500"}`}>
            {displayStatus}
          </span>
        ) : null}
      </div>
      <div className="flex items-center gap-1.5 ml-2">
        {onEdit && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
            className="p-2 text-ink-500 hover:bg-ink-50 dark:hover:bg-white/5 rounded-xl transition-colors"
            title="Edit expense"
          >
            <Pencil className="h-4 w-4" />
          </button>
        )}
        {onDelete && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl transition-colors"
            title="Delete expense"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </motion.div>
  );
}
