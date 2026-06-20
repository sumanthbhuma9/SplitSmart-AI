import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Eye, EyeOff, Sparkles, Check } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext.jsx";
import LoadingSpinner from "../components/LoadingSpinner.jsx";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);

  const checks = useMemo(
    () => ({
      length: password.length >= 6,
      match: password.length > 0 && password === confirm,
      email: /^\S+@\S+\.\S+$/.test(email),
      name: name.trim().length >= 2,
    }),
    [name, email, password, confirm]
  );
  const valid = Object.values(checks).every(Boolean);

  const submit = async (e) => {
    e.preventDefault();
    if (!valid) return toast.error("Please complete all fields");
    setLoading(true);
    try {
      await register(name.trim(), email.trim(), password);
      toast.success("Account created!");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not create account");
    } finally {
      setLoading(false);
    }
  };

  const Item = ({ ok, children }) => (
    <li className={`flex items-center gap-2 text-xs ${ok ? "text-emerald-500" : "text-ink-400"}`}>
      <span className={`h-4 w-4 rounded-full grid place-items-center ${ok ? "bg-emerald-500/15" : "bg-ink-200/60 dark:bg-white/5"}`}>
        <Check className="h-3 w-3" />
      </span>
      {children}
    </li>
  );

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-ink-50 dark:bg-ink-950">
      <div className="flex items-center justify-center p-6 order-2 lg:order-1">
        <motion.form
          onSubmit={submit}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="card w-full max-w-md p-8"
        >
          <div className="lg:hidden flex items-center gap-2 mb-6">
            <div className="h-9 w-9 rounded-xl bg-gradient-brand grid place-items-center text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <p className="font-display font-semibold">SplitSmart AI</p>
          </div>

          <h2 className="font-display text-2xl font-semibold">Create your account</h2>
          <p className="text-sm text-ink-500 dark:text-ink-400 mt-1">Free forever. No credit card required.</p>

          <div className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-medium text-ink-500 dark:text-ink-400">Full name</label>
              <input
                className="input mt-1"
                placeholder=""
                autoComplete="off"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-ink-500 dark:text-ink-400">Email</label>
              <input
                type="email"
                className="input mt-1"
                placeholder=""
                autoComplete="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-ink-500 dark:text-ink-400">Password</label>
                <div className="relative mt-1">
                  <input
                    type={showPwd ? "text" : "password"}
                    className="input pr-10"
                    placeholder=""
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button type="button" onClick={() => setShowPwd((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-ink-400">
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-ink-500 dark:text-ink-400">Confirm</label>
                <input
                  type={showPwd ? "text" : "password"}
                  className="input mt-1"
                  placeholder=""
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </div>
            </div>

            <ul className="grid grid-cols-2 gap-y-1.5 gap-x-3 mt-2">
              <Item ok={checks.name}>Name added</Item>
              <Item ok={checks.email}>Valid email</Item>
              <Item ok={checks.length}>6+ characters</Item>
              <Item ok={checks.match}>Passwords match</Item>
            </ul>

            <button type="submit" disabled={loading || !valid} className="btn-primary w-full">
              {loading ? <LoadingSpinner size={16} /> : null}
              Create account
            </button>

            <p className="text-center text-sm text-ink-500 dark:text-ink-400">
              Already have an account?{" "}
              <Link to="/login" className="text-brand-500 font-medium hover:underline">Log in</Link>
            </p>
          </div>
        </motion.form>
      </div>

      <div className="relative hidden lg:flex items-center justify-center overflow-hidden bg-ink-900 text-white order-1 lg:order-2">
        <div className="absolute inset-0 bg-gradient-mesh opacity-90" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(34,211,238,.5),transparent_55%)]" />
        <div className="relative z-10 max-w-md p-12">
          <h1 className="font-display text-4xl xl:text-5xl font-semibold leading-tight tracking-tight">
            Built for the way you split today.
          </h1>
          <p className="mt-4 text-ink-300 text-sm leading-relaxed">
            Trips, roommates, projects — SplitSmart AI keeps the numbers fair and the math invisible.
          </p>
          <div className="mt-10 card bg-white/5 border-white/10 p-5">
            <p className="text-sm text-ink-300">"Replaced our trip spreadsheet on day one."</p>
            <div className="mt-3 flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-gradient-brand" />
              <div>
                <p className="text-sm font-medium">Riya M.</p>
                <p className="text-[11px] text-ink-400">Goa Trip, 8 people</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
