import { motion } from "framer-motion";

export default function Pagination({ page, pages, total, onPageChange }) {
  if (pages <= 1) return null;

  const getPageNumbers = () => {
    const nums = [];
    const maxVisible = 5;

    if (pages <= maxVisible) {
      for (let i = 1; i <= pages; i++) nums.push(i);
    } else {
      nums.push(1);
      let start = Math.max(2, page - 1);
      let end = Math.min(pages - 1, page + 1);
      if (page <= 2) end = Math.min(4, pages - 1);
      if (page >= pages - 1) start = Math.max(pages - 3, 2);
      if (start > 2) nums.push("...");
      for (let i = start; i <= end; i++) nums.push(i);
      if (end < pages - 1) nums.push("...");
      nums.push(pages);
    }
    return nums;
  };

  return (
    <div className="flex items-center justify-between mt-4">
      <p className="text-xs text-ink-500 dark:text-ink-400">
        Page {page} of {pages} · {total} items
      </p>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="btn-ghost !px-2 !py-1.5 text-xs disabled:opacity-30"
        >
          ← Prev
        </button>
        {getPageNumbers().map((num, i) =>
          num === "..." ? (
            <span key={`dots-${i}`} className="px-2 text-xs text-ink-400">…</span>
          ) : (
            <motion.button
              key={num}
              onClick={() => onPageChange(num)}
              whileTap={{ scale: 0.95 }}
              className={`h-8 w-8 rounded-lg text-xs font-medium transition ${
                num === page
                  ? "bg-gradient-brand text-white shadow-glow"
                  : "text-ink-600 dark:text-ink-300 hover:bg-ink-100 dark:hover:bg-white/5"
              }`}
            >
              {num}
            </motion.button>
          )
        )}
        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pages}
          className="btn-ghost !px-2 !py-1.5 text-xs disabled:opacity-30"
        >
          Next →
        </button>
      </div>
    </div>
  );
}
