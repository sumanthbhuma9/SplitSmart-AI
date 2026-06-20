import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Award, Sparkles, TrendingUp, Wallet, Users as UsersIcon, X, Check, Edit2 } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext.jsx";
import StatCard from "../components/StatCard.jsx";
import { initials, avatarColor, formatINR, formatDate } from "../utils/format.js";
import { authService } from "../services/authService.js";
import LoadingSpinner from "../components/LoadingSpinner.jsx";
import DeleteAccountModal from "../components/DeleteAccountModal.jsx";

const BADGES = [
  { name: "Budget Master", desc: "Stayed under budget 3 months in a row", emoji: "🏆", color: "from-amber-500 to-orange-400" },
  { name: "Saver", desc: "Saved ₹5k+ this quarter", emoji: "💎", color: "from-emerald-500 to-teal-400" },
  { name: "Consistent Tracker", desc: "Logged expenses every week", emoji: "📈", color: "from-brand-500 to-mint-400" },
  { name: "Early Settler", desc: "Settled balances within 48 hours", emoji: "⚡", color: "from-fuchsia-500 to-rose-400" },
];

export default function Profile() {
  const { user } = useAuth();
  const name = user?.name || "You";

  const [stats, setStats] = useState({ groupsJoined: 0, totalSpent: 0, thisMonthSpent: 0 });
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const loadStats = () => {
    setLoading(true);
    authService.profile()
      .then((res) => {
        if (res?.stats) setStats(res.stats);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadStats();
  }, [user]); // reload if user updates

  return (
    <div className="space-y-6 pb-24">
      <div className="card p-6 relative overflow-hidden">
        <div className="absolute inset-x-0 -top-24 h-48 bg-gradient-mesh opacity-60 pointer-events-none" />
        <div className="relative flex flex-wrap items-center gap-5">
          <div className={`h-20 w-20 rounded-2xl bg-gradient-to-br ${avatarColor(name)} text-white grid place-items-center text-2xl font-display font-semibold shadow-glow`}>
            {initials(name)}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-display text-2xl font-semibold tracking-tight">{name}</h1>
            <p className="text-sm text-ink-500 dark:text-ink-400">{user?.email}</p>
            <p className="text-xs text-ink-400 mt-1">Member since {user?.createdAt ? formatDate(user.createdAt) : "—"}</p>
          </div>
          <button onClick={() => setEditOpen(true)} className="btn-secondary flex items-center gap-1.5">
            <Edit2 className="h-3.5 w-3.5" /> Edit profile
          </button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="This month" value={formatINR(stats.thisMonthSpent)} hint="User share this month" icon={<Wallet className="h-4 w-4" />} accent="brand" />
        <StatCard label="Total expenses" value={formatINR(stats.totalSpent)} hint="All time user share" icon={<TrendingUp className="h-4 w-4" />} accent="success" />
        <StatCard label="Groups joined" value={loading ? "—" : stats.groupsJoined} hint="Active ledgers" icon={<UsersIcon className="h-4 w-4" />} accent="warn" />
        <StatCard label="Avg. settle time" value="1.4d" hint="Faster than 80% of users" icon={<Sparkles className="h-4 w-4" />} accent="danger" />
      </div>

      <motion.div className="card p-5 bg-gradient-mesh" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-2 mb-3">
          <div className="h-8 w-8 rounded-lg bg-gradient-brand grid place-items-center text-white"><Sparkles className="h-4 w-4" /></div>
          <p className="font-display font-semibold">Spending insights</p>
        </div>
        <ul className="grid md:grid-cols-2 gap-3 text-sm">
          <li className="rounded-xl bg-white/70 dark:bg-white/5 border border-ink-100 dark:border-white/10 p-4">Food and Travel make up the majority of shared spending.</li>
          <li className="rounded-xl bg-white/70 dark:bg-white/5 border border-ink-100 dark:border-white/10 p-4">You settle expenses 2× faster than average.</li>
          <li className="rounded-xl bg-white/70 dark:bg-white/5 border border-ink-100 dark:border-white/10 p-4">Shared ledger balances are calculated live on each transaction.</li>
          <li className="rounded-xl bg-white/70 dark:bg-white/5 border border-ink-100 dark:border-white/10 p-4">Keep tracking to unlock achievements and budget badges.</li>
        </ul>
      </motion.div>

      <div>
        <div className="flex items-center gap-2 mb-3">
          <Award className="h-4 w-4 text-amber-500" />
          <p className="font-display text-lg font-semibold">Achievements</p>
        </div>
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {BADGES.map((b, i) => (
            <motion.div key={b.name} className="card p-5 text-center"
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              whileHover={{ y: -4 }}>
              <div className={`mx-auto h-14 w-14 rounded-2xl bg-gradient-to-br ${b.color} text-white grid place-items-center text-2xl shadow-glow`}>
                {b.emoji}
              </div>
              <p className="font-display font-semibold mt-3">{b.name}</p>
              <p className="text-xs text-ink-500 dark:text-ink-400 mt-1">{b.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>

      <div className="mt-12 pt-8 border-t border-rose-100 dark:border-rose-900/30">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-rose-500 dark:text-rose-400">Danger Zone</h2>
            <p className="text-sm text-ink-500 dark:text-ink-400 mt-1">Permanently delete your account and anonymize your personal data.</p>
          </div>
          <button onClick={() => setDeleteOpen(true)} className="btn-danger whitespace-nowrap">
            Delete Account
          </button>
        </div>
      </div>

      <EditProfileModal open={editOpen} onClose={() => setEditOpen(false)} />
      <DeleteAccountModal open={deleteOpen} onClose={() => setDeleteOpen(false)} />
    </div>
  );
}

function EditProfileModal({ open, onClose }) {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setName(user?.name || "");
      setEmail(user?.email || "");
      setPassword("");
    }
  }, [open, user]);

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return toast.error("Name is required");
    if (!email.trim()) return toast.error("Email is required");

    setLoading(true);
    try {
      await updateProfile(name.trim(), email.trim(), password || undefined);
      toast.success("Profile updated!");
      onClose();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div className="fixed inset-0 z-50 grid place-items-center p-4 bg-ink-950/60 backdrop-blur-sm"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.form onSubmit={submit} onClick={(e) => e.stopPropagation()}
            initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 12, opacity: 0 }}
            className="card w-full max-w-md p-6 relative">
            <button type="button" onClick={onClose} className="absolute right-4 top-4 btn-ghost !p-2">
              <X className="h-4 w-4" />
            </button>
            <h2 className="font-display text-lg font-semibold">Edit profile</h2>
            <p className="text-xs text-ink-500 dark:text-ink-400 mt-1">Update your account details below.</p>
            
            <div className="mt-5 space-y-4">
              <div>
                <label className="text-xs font-medium text-ink-500 dark:text-ink-400">Full Name</label>
                <input className="input mt-1" placeholder="Your Name" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-medium text-ink-500 dark:text-ink-400">Email Address</label>
                <input type="email" className="input mt-1" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-medium text-ink-500 dark:text-ink-400">New Password (leave empty to keep current)</label>
                <input type="password" className="input mt-1" placeholder="At least 6 characters" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
              <button disabled={loading} className="btn-primary">
                {loading ? <LoadingSpinner size={16} /> : <Check className="h-4 w-4" />} Save
              </button>
            </div>
          </motion.form>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
