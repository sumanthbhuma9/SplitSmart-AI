import { NavLink } from "react-router-dom";
import { LayoutDashboard, Users, User, Sparkles, BarChart3, Bell } from "lucide-react";
import { motion } from "framer-motion";

const items = [
  { to: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { to: "/groups", label: "Groups", Icon: Users },
  { to: "/analytics", label: "Analytics", Icon: BarChart3 },
  { to: "/notifications", label: "Notifications", Icon: Bell },
  { to: "/profile", label: "Profile", Icon: User },
];

export default function Sidebar() {
  return (
    <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-ink-100 dark:border-white/5 bg-white/70 dark:bg-ink-950/70 backdrop-blur-xl">
      <div className="px-5 py-5 flex items-center gap-2.5">
        <div className="h-9 w-9 rounded-xl bg-gradient-brand grid place-items-center text-white shadow-glow">
          <Sparkles className="h-5 w-5" />
        </div>
        <div>
          <p className="font-display font-semibold leading-none">SplitSmart</p>
          <p className="text-[10px] uppercase tracking-[0.18em] text-ink-500 dark:text-ink-400">AI</p>
        </div>
      </div>
      <nav className="px-3 mt-2 flex-1">
        {items.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `relative flex items-center gap-3 rounded-xl px-3 py-2.5 my-0.5 text-sm transition ${
                isActive
                  ? "text-ink-900 dark:text-white bg-ink-100/80 dark:bg-white/5"
                  : "text-ink-600 dark:text-ink-300 hover:bg-ink-100/60 dark:hover:bg-white/5"
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive ? (
                  <motion.span
                    layoutId="active-pill"
                    className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-gradient-brand"
                  />
                ) : null}
                <Icon className="h-4 w-4" />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="m-4 card p-4 bg-gradient-mesh">
        <p className="text-xs font-medium text-ink-600 dark:text-ink-200">Pro tip</p>
        <p className="text-xs text-ink-500 dark:text-ink-400 mt-1">
          Add expenses faster — our AI auto-categorizes from descriptions.
        </p>
      </div>
    </aside>
  );
}
