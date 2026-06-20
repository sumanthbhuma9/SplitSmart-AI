import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Sparkles, ArrowLeft, Eye, EyeOff, ShieldCheck, Mail, Lock } from "lucide-react";
import toast from "react-hot-toast";
import { authService } from "../services/authService.js";
import LoadingSpinner from "../components/LoadingSpinner.jsx";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const emailParam = searchParams.get("email");
    const codeParam = searchParams.get("code");
    if (emailParam) setEmail(emailParam);
    if (codeParam) setCode(codeParam);
  }, [searchParams]);

  const submit = async (e) => {
    e.preventDefault();
    if (!email) return toast.error("Email is required");
    if (!code) return toast.error("Verification code is required");
    if (!password) return toast.error("Password is required");
    if (password.length < 6) return toast.error("Password must be at least 6 characters");
    if (password !== confirm) return toast.error("Passwords do not match");

    setLoading(true);
    try {
      await authService.resetPassword({
        email: email.trim(),
        token: code.trim(),
        password,
      });
      toast.success("Password reset successful! You can now log in.");
      navigate("/login", { replace: true });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to reset password. Check details or code expiry.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-ink-50 dark:bg-ink-950">
      {/* Left: brand panel */}
      <div className="relative hidden lg:flex items-center justify-center overflow-hidden bg-ink-900 text-white">
        <div className="absolute inset-0 bg-gradient-mesh opacity-90" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(91,92,246,.5),transparent_55%)]" />
        <div className="relative z-10 max-w-md p-12">
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-xl bg-gradient-brand grid place-items-center shadow-glow">
              <Sparkles className="h-5 w-5" />
            </div>
            <p className="font-display text-xl font-semibold">SplitSmart AI</p>
          </div>
          <h1 className="mt-10 font-display text-4xl xl:text-5xl font-semibold leading-tight tracking-tight">
            Security<br />
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-mint-400 to-brand-300">
              Guaranteed.
            </span>
          </h1>
          <p className="mt-4 text-ink-300 text-sm leading-relaxed">
            Your credentials are encrypted and stored safely. Reset your password now to restore full access.
          </p>
        </div>
      </div>

      {/* Right: form */}
      <div className="flex items-center justify-center p-6">
        <motion.form
          onSubmit={submit}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="card w-full max-w-md p-8 relative"
        >
          <div className="absolute -top-12 left-1/2 -translate-x-1/2 h-24 w-24 rounded-full bg-gradient-brand blur-3xl opacity-50 lg:hidden" />
          <Link to="/forgot-password" className="btn-ghost !p-2 absolute left-4 top-4 !rounded-xl">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="lg:hidden flex items-center gap-2 mb-6 mt-4">
            <div className="h-9 w-9 rounded-xl bg-gradient-brand grid place-items-center text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <p className="font-display font-semibold">SplitSmart AI</p>
          </div>

          <h2 className="font-display text-2xl font-semibold mt-4">Reset password</h2>
          <p className="text-sm text-ink-500 dark:text-ink-400 mt-1">Enter your verification code and choose a new password.</p>

          <div className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-medium text-ink-500 dark:text-ink-400">Email Address</label>
              <div className="relative mt-1">
                <input
                  type="email"
                  required
                  autoComplete="off"
                  className="input pl-10"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-ink-500 dark:text-ink-400">Verification Code</label>
              <div className="relative mt-1">
                <input
                  type="text"
                  required
                  autoComplete="off"
                  className="input pl-10 font-mono tracking-widest"
                  placeholder="123456"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
                <ShieldCheck className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-ink-500 dark:text-ink-400">New Password</label>
                <div className="relative mt-1">
                  <input
                    type={showPwd ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    className="input pl-10 pr-10"
                    placeholder="Min. 6 chars"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-ink-400 hover:text-ink-600 dark:hover:text-ink-200"
                  >
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-ink-500 dark:text-ink-400">Confirm Password</label>
                <input
                  type={showPwd ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  className="input mt-1"
                  placeholder="Repeat password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
              {loading ? <LoadingSpinner size={16} /> : null}
              Reset Password
            </button>

            <p className="text-center text-sm text-ink-500 dark:text-ink-400">
              Back to{" "}
              <Link to="/login" className="text-brand-500 font-medium hover:underline">
                Log in
              </Link>
            </p>
          </div>
        </motion.form>
      </div>
    </div>
  );
}
