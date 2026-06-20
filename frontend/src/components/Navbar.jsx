import { useEffect, useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogOut, Search, Plus, Sparkles, X, Users, Receipt } from "lucide-react";
import ThemeToggle from "./ThemeToggle.jsx";
import NotificationBell from "./NotificationBell.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { initials, avatarColor, formatINR } from "../utils/format.js";
import api from "../services/api.js";

export default function Navbar({ onAddExpense }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const name = user?.name || "You";

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const containerRef = useRef(null);
  const abortRef = useRef(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target))
        setShowDropdown(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Debounced search with AbortController to cancel stale requests
  useEffect(() => {
    if (!query.trim() || query.trim().length < 2) {
      setResults([]);
      setShowDropdown(false);
      return;
    }

    const timer = setTimeout(async () => {
      if (abortRef.current) abortRef.current.abort();
      abortRef.current = new AbortController();

      setSearching(true);
      setShowDropdown(true);
      try {
        const res = await api.get("/search", {
          params: { q: query.trim(), limit: 8 },
          signal: abortRef.current.signal,
        });
        setResults(res.data?.results || []);
      } catch (err) {
        if (err.name !== "CanceledError") setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const clearSearch = () => {
    setQuery("");
    setResults([]);
    setShowDropdown(false);
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-ink-100 dark:border-white/5 bg-white/80 dark:bg-ink-950/80 backdrop-blur-xl">
      <div className="flex items-center gap-3 px-4 lg:px-6 h-16">
        {/* Mobile logo */}
        <Link to="/dashboard" className="lg:hidden flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-gradient-brand grid place-items-center text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <span className="font-display font-semibold">SplitSmart</span>
        </Link>

        {/* Search */}
        <div ref={containerRef} className="hidden md:flex flex-1 max-w-md relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
          <input
            placeholder="Search expenses, groups…"
            className="input pl-9 pr-9"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => results.length > 0 && setShowDropdown(true)}
          />
          {query && (
            <button
              onClick={clearSearch}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-600 dark:hover:text-ink-200"
              type="button"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}

          {showDropdown && query.trim().length >= 2 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-ink-900 border border-ink-100 dark:border-white/5 rounded-2xl shadow-xl overflow-hidden z-50 max-h-80 overflow-y-auto">
              {searching ? (
                <div className="p-4 text-xs text-ink-500 text-center">Searching…</div>
              ) : results.length === 0 ? (
                <div className="p-4 text-xs text-ink-500 text-center">No results found</div>
              ) : (
                <div className="p-2 space-y-0.5">
                  {results.map((e) => (
                    <Link
                      key={e._id}
                      to={`/groups/${e.groupId}`}
                      onClick={clearSearch}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-ink-50 dark:hover:bg-white/5 transition text-sm"
                    >
                      <div className="h-7 w-7 rounded-lg bg-brand-50 dark:bg-brand-950/40 text-brand-500 grid place-items-center font-semibold text-xs flex-shrink-0">
                        <Receipt className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium truncate text-ink-900 dark:text-white">{e.description}</p>
                        <p className="text-[10px] text-ink-500 truncate">{e.group} · {e.paidBy}</p>
                      </div>
                      <p className="text-xs font-semibold font-display text-ink-900 dark:text-white flex-shrink-0">
                        {formatINR(e.amount)}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex-1 md:hidden" />

        <button onClick={onAddExpense} className="btn-primary hidden sm:inline-flex">
          <Plus className="h-4 w-4" /> Add expense
        </button>

        <ThemeToggle />
        <NotificationBell />

        <div className="flex items-center gap-2 pl-2 border-l border-ink-100 dark:border-white/10">
          <div className={`h-9 w-9 rounded-full bg-gradient-to-br ${avatarColor(name)} text-white grid place-items-center text-xs font-semibold cursor-pointer`}
            onClick={() => navigate("/profile")}
            title="Profile"
          >
            {initials(name)}
          </div>
          <div className="hidden md:block">
            <p className="text-sm font-medium leading-tight">{name}</p>
            <p className="text-[11px] text-ink-500 dark:text-ink-400">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="btn-ghost !p-2"
            aria-label="Log out"
            title="Log out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
