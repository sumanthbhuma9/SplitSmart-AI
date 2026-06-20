import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, X } from "lucide-react";

export default function ConfirmModal({ open, title, message, onConfirm, onCancel, confirmText = "Confirm", cancelText = "Cancel", isDanger = false }) {
  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 grid place-items-center p-4 bg-ink-950/60 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onCancel}
      >
        <motion.div
          initial={{ y: 24, opacity: 0, scale: 0.98 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 12, opacity: 0, scale: 0.98 }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
          onClick={(e) => e.stopPropagation()}
          className="card w-full max-w-sm p-6 relative"
        >
          <button type="button" onClick={onCancel} className="absolute right-4 top-4 btn-ghost !p-2">
            <X className="h-4 w-4" />
          </button>

          <div className="flex flex-col items-center text-center">
            <div className={`h-12 w-12 rounded-full flex items-center justify-center mb-4 ${isDanger ? 'bg-rose-100 text-rose-500 dark:bg-rose-500/20' : 'bg-brand-100 text-brand-500 dark:bg-brand-500/20'}`}>
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h2 className="font-display text-lg font-semibold mb-2">{title}</h2>
            <p className="text-sm text-ink-500 dark:text-ink-400 mb-6">{message}</p>
          </div>

          <div className="flex gap-3 w-full">
            <button type="button" onClick={onCancel} className="btn-ghost flex-1">
              {cancelText}
            </button>
            <button 
              type="button" 
              onClick={() => {
                onConfirm();
                onCancel();
              }} 
              className={`flex-1 ${isDanger ? 'btn-danger' : 'btn-primary'}`}
            >
              {confirmText}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
