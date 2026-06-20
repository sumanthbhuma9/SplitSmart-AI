import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { Eye, EyeOff, Sparkles, ShieldCheck, TrendingUp } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext.jsx";
import LoadingSpinner from "../components/LoadingSpinner.jsx";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPwd, setShowPwd] = useState(false);
  const [remember, setRemember] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!email || !password) return toast.error("Enter email and password");
    setLoading(true);
    try {
      await login(email.trim(), password, remember);
      toast.success("Welcome back!");
      const dest = location.state?.from || "/dashboard";
      navigate(dest, { replace: true });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Invalid credentials");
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
            Split with friends.<br />
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-mint-400 to-brand-300">
              Settle with intelligence.
            </span>
          </h1>
          <p className="mt-4 text-ink-300 text-sm leading-relaxed">
            The smartest way to track shared expenses. AI categorization, beautiful insights, zero awkward conversations.
          </p>
          <div className="mt-10 grid grid-cols-1 gap-3">
            {[
              { Icon: TrendingUp, t: "AI spending insights", s: "See exactly where your money goes." },
              { Icon: ShieldCheck, t: "Bank-grade security", s: "JWT auth, encrypted at rest." },
            ].map(({ Icon, t, s }) => (
              <div key={t} className="flex items-start gap-3 rounded-xl bg-white/5 border border-white/10 p-3 backdrop-blur">
                <div className="h-9 w-9 rounded-lg bg-gradient-brand grid place-items-center"><Icon className="h-4 w-4" /></div>
                <div>
                  <p className="text-sm font-medium">{t}</p>
                  <p className="text-xs text-ink-300">{s}</p>
                </div>
              </div>
            ))}
          </div>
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
          <div className="lg:hidden flex items-center gap-2 mb-6">
            <div className="h-9 w-9 rounded-xl bg-gradient-brand grid place-items-center text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <p className="font-display font-semibold">SplitSmart AI</p>
          </div>

          <h2 className="font-display text-2xl font-semibold">Welcome back</h2>
          <p className="text-sm text-ink-500 dark:text-ink-400 mt-1">Log in to your account to continue.</p>

          <div className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-medium text-ink-500 dark:text-ink-400">Email</label>
              <input
                type="email"
                autoComplete="off"
                className="input mt-1"
                placeholder=""
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-ink-500 dark:text-ink-400">Password</label>
                <Link to="/forgot-password" className="text-xs text-brand-500 hover:underline">Forgot password?</Link>
              </div>
              <div className="relative mt-1">
                <input
                  type={showPwd ? "text" : "password"}
                  autoComplete="new-password"
                  className="input pr-10"
                  placeholder=""
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-ink-400 hover:text-ink-700 dark:hover:text-ink-200"
                  aria-label="Toggle password visibility"
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm text-ink-600 dark:text-ink-300 select-none">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="h-4 w-4 rounded border-ink-300 text-brand-500 focus:ring-brand-500"
              />
              Remember me on this device
            </label>

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? <LoadingSpinner size={16} /> : null}
              Log in
            </button>

            <p className="text-center text-sm text-ink-500 dark:text-ink-400">
              New here?{" "}
              <Link to="/register" className="text-brand-500 font-medium hover:underline">
                Create an account
              </Link>
            </p>
          </div>
        </motion.form>
      </div>
    </div>
  );
}
