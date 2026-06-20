import { motion } from "framer-motion";

export default function StatCard({ label, value, hint, icon, accent = "brand", delay = 0 }) {
  const accents = {
    brand: "from-brand-500 to-mint-400",
    danger: "from-rose-500 to-orange-400",
    success: "from-emerald-500 to-teal-400",
    warn: "from-amber-500 to-orange-400",
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay }}
      whileHover={{ y: -2 }}
      className="card p-5 relative overflow-hidden"
    >
      <div className={`absolute -top-12 -right-12 h-32 w-32 rounded-full bg-gradient-to-br ${accents[accent]} opacity-20 blur-2xl`} />
      <div className="flex items-center justify-between">
        <p className="text-xs uppercase tracking-wider text-ink-500 dark:text-ink-400">{label}</p>
        {icon ? (
          <div className={`h-9 w-9 rounded-xl bg-gradient-to-br ${accents[accent]} text-white grid place-items-center shadow-glow`}>
            {icon}
          </div>
        ) : null}
      </div>
      <p className="mt-3 text-2xl font-display font-semibold tracking-tight">{value}</p>
      {hint ? <p className="mt-1 text-xs text-ink-500 dark:text-ink-400">{hint}</p> : null}
    </motion.div>
  );
}
