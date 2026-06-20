import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, X, Check } from "lucide-react";
import toast from "react-hot-toast";
import { authService } from "../services/authService.js";
import { useAuth } from "../context/AuthContext.jsx";
import LoadingSpinner from "./LoadingSpinner.jsx";

export default function DeleteAccountModal({ open, onClose }) {
  const { logout } = useAuth();
  const [step, setStep] = useState(1); // 1 = Warning, 2 = Verify OTP
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRequestDeletion = async () => {
    setLoading(true);
    try {
      await authService.requestAccountDeletion();
      toast.success("Verification code sent to your email");
      setStep(2);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to send verification code");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmDeletion = async (e) => {
    e.preventDefault();
    if (!otp || otp.length !== 6) {
      return toast.error("Please enter a valid 6-digit code");
    }

    setLoading(true);
    try {
      await authService.confirmAccountDeletion(otp);
      toast.success("Account permanently deleted");
      // Clean up local state and redirect to login
      onClose();
      await logout();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Invalid verification code");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-center p-4 bg-ink-950/60 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => {
            if (!loading) onClose();
          }}
        >
          <motion.div
            initial={{ y: 24, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 12, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            className="card w-full max-w-md p-6 relative"
          >
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="absolute right-4 top-4 btn-ghost !p-2"
            >
              <X className="h-4 w-4" />
            </button>

            {step === 1 ? (
              <div className="flex flex-col items-center text-center mt-2">
                <div className="h-16 w-16 rounded-full flex items-center justify-center mb-4 bg-rose-100 text-rose-500 dark:bg-rose-500/20">
                  <AlertTriangle className="h-8 w-8" />
                </div>
                <h2 className="font-display text-xl font-bold mb-2 text-rose-500 dark:text-rose-400">
                  Delete Account
                </h2>
                <p className="text-sm text-ink-600 dark:text-ink-300 mb-4">
                  This action is <strong>permanent and cannot be undone</strong>. Your personal data will be anonymized to preserve group ledgers, and you will lose access to all your groups.
                </p>
                <div className="w-full bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 p-3 rounded-lg text-sm mb-6 border border-rose-100 dark:border-rose-900/50">
                  We will send a 6-digit verification code to your registered email to confirm this action.
                </div>

                <div className="flex gap-3 w-full">
                  <button type="button" onClick={onClose} disabled={loading} className="btn-ghost flex-1">
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleRequestDeletion}
                    disabled={loading}
                    className="flex-1 btn-danger"
                  >
                    {loading ? <LoadingSpinner size={16} /> : "Continue"}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmDeletion} className="flex flex-col items-center mt-2">
                <div className="w-full text-center mb-6">
                  <h2 className="font-display text-xl font-bold mb-2">Check your email</h2>
                  <p className="text-sm text-ink-500 dark:text-ink-400">
                    We sent a 6-digit verification code to your email address. Enter it below to permanently delete your account.
                  </p>
                </div>

                <div className="w-full mb-6">
                  <label className="text-xs font-medium text-ink-500 dark:text-ink-400 block mb-1">
                    Verification Code
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="123456"
                    className="input text-center text-2xl tracking-[0.25em] font-display py-3"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ""))}
                    autoFocus
                  />
                </div>

                <div className="flex gap-3 w-full">
                  <button type="button" onClick={onClose} disabled={loading} className="btn-ghost flex-1">
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading || otp.length !== 6}
                    className="flex-1 btn-danger"
                  >
                    {loading ? <LoadingSpinner size={16} /> : "Permanently Delete"}
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
