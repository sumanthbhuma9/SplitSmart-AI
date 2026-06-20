import { useEffect, useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Wallet, ArrowDownLeft, ArrowUpRight, Users, Plus, Sparkles, TrendingUp,
} from "lucide-react";
import {
  LineChart, Line, PieChart, Pie, Cell, ResponsiveContainer,
  XAxis, YAxis, Tooltip, CartesianGrid,
} from "recharts";

import StatCard from "../components/StatCard.jsx";
import CategoryBadge from "../components/CategoryBadge.jsx";
import LoadingSpinner from "../components/LoadingSpinner.jsx";
import { groupService } from "../services/groupService.js";
import { expenseService } from "../services/expenseService.js";
import { aiService } from "../services/aiService.js";
import { formatINR, formatDate } from "../utils/format.js";
import { CATEGORY_META } from "../utils/category.js";
import { useTheme } from "../hooks/useTheme.js";

const MOCK_MONTHLY = [
  { m: "Jan", v: 4200 }, { m: "Feb", v: 5400 }, { m: "Mar", v: 4800 },
  { m: "Apr", v: 7200 }, { m: "May", v: 6100 }, { m: "Jun", v: 8400 },
  { m: "Jul", v: 7600 }, { m: "Aug", v: 9100 },
];
const MOCK_CATS = [
  { name: "Food", value: 4200 },
  { name: "Travel", value: 3100 },
  { name: "Entertainment", value: 1800 },
  { name: "Shopping", value: 2400 },
  { name: "Bills", value: 2900 },
  { name: "Other", value: 900 },
];
const PIE_COLORS = ["#f97316", "#0ea5e9", "#d946ef", "#10b981", "#f59e0b", "#94a3b8"];
const MOCK_TX = [
  { description: "Goa Villa booking", amount: 12000, group: "Goa Trip", date: "2026-06-12", status: "Pending", category: "Travel" },
  { description: "Swiggy — group dinner", amount: 850, group: "Hostel Roommates", date: "2026-06-10", status: "Settled", category: "Food" },
  { description: "Movie night PVR", amount: 1600, group: "Friends Group", date: "2026-06-08", status: "Settled", category: "Entertainment" },
  { description: "Electricity bill", amount: 2400, group: "Flat Expenses", date: "2026-06-05", status: "Pending", category: "Bills" },
  { description: "Amazon — kitchenware", amount: 1899, group: "Flat Expenses", date: "2026-06-02", status: "Settled", category: "Shopping" },
];

export default function Dashboard() {
  const { openAddExpense, searchQuery } = useOutletContext() || {};
  const { theme } = useTheme();
  const [groups, setGroups] = useState([]);
  const [dashboardData, setDashboardData] = useState({
    recentTransactions: [],
    categoryStats: [],
    monthlyStats: [],
  });
  const [loading, setLoading] = useState(true);
  const [aiInsights, setAiInsights] = useState([]);
  const [loadingInsights, setLoadingInsights] = useState(false);

  const [filterGroup, setFilterGroup] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterDate, setFilterDate] = useState("all");

  const loadData = async () => {
    setLoading(true);
    try {
      const [gRes, dRes] = await Promise.allSettled([
        groupService.list(),
        expenseService.dashboard(),
      ]);

      if (gRes.status === "fulfilled") {
        setGroups(gRes.value?.groups || gRes.value?.data || []);
      }
      if (dRes.status === "fulfilled") {
        setDashboardData({
          recentTransactions: dRes.value?.recentTransactions || [],
          categoryStats: dRes.value?.categoryStats || [],
          monthlyStats: dRes.value?.monthlyStats || [],
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadInsights = async () => {
    setLoadingInsights(true);
    try {
      const res = await aiService.insights();
      setAiInsights(res?.insights || res?.data || res || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingInsights(false);
    }
  };

  useEffect(() => {
    loadData();
    loadInsights();
  }, []);

  const totals = useMemo(() => {
    let balance = 0, toPay = 0, toReceive = 0;
    groups.forEach((g) => {
      const b = Number(g.balance || 0);
      balance += b;
      if (b < 0) toPay += -b;
      else toReceive += b;
    });
    return { balance, toPay, toReceive, active: groups.length };
  }, [groups]);

  const filteredTransactions = useMemo(() => {
    let tx = [...(dashboardData.recentTransactions || [])];
    if (filterGroup !== "all") {
      tx = tx.filter((x) => x.groupId === filterGroup);
    }
    if (filterCategory !== "all") {
      tx = tx.filter((x) => x.category === filterCategory);
    }
    if (filterDate !== "all") {
      const now = new Date();
      tx = tx.filter((x) => {
        const date = new Date(x.date || x.createdAt);
        const diffDays = (now - date) / (1000 * 60 * 60 * 24);
        if (filterDate === "week") return diffDays <= 7;
        if (filterDate === "month") return diffDays <= 30;
        return true;
      });
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      tx = tx.filter((x) =>
        x.description?.toLowerCase().includes(q) ||
        x.category?.toLowerCase().includes(q) ||
        x.group?.toLowerCase().includes(q) ||
        x.paidBy?.toLowerCase().includes(q)
      );
    }
    return tx;
  }, [dashboardData.recentTransactions, filterGroup, filterCategory, filterDate, searchQuery]);

  const displayMonthlyStats = useMemo(() => {
    const defaultStats = [
      { m: "Jan", v: 0 }, { m: "Feb", v: 0 }, { m: "Mar", v: 0 },
      { m: "Apr", v: 0 }, { m: "May", v: 0 }, { m: "Jun", v: 0 },
      { m: "Jul", v: 0 }, { m: "Aug", v: 0 }, { m: "Sep", v: 0 },
      { m: "Oct", v: 0 }, { m: "Nov", v: 0 }, { m: "Dec", v: 0 }
    ];
    if (!dashboardData.monthlyStats?.length) return defaultStats;
    return dashboardData.monthlyStats;
  }, [dashboardData.monthlyStats]);

  const displayCategoryStats = useMemo(() => {
    const hasValues = (dashboardData.categoryStats || []).some(c => c.value > 0);
    if (!hasValues) {
      return [
        { name: "Food", value: 0 },
        { name: "Travel", value: 0 },
        { name: "Entertainment", value: 0 },
        { name: "Shopping", value: 0 },
        { name: "Bills", value: 0 },
        { name: "Other", value: 0 },
      ];
    }
    return dashboardData.categoryStats;
  }, [dashboardData.categoryStats]);

  const isDark = theme === "dark";
  const tooltipContentStyle = {
    background: isDark ? "rgba(13, 16, 31, 0.95)" : "#ffffff",
    border: isDark ? "1px solid rgba(255, 255, 255, 0.08)" : "1px solid rgba(0, 0, 0, 0.08)",
    borderRadius: "12px",
    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
  };
  const tooltipItemStyle = {
    color: isDark ? "#f6f7fb" : "#0d101f",
  };
  const tooltipLabelStyle = {
    color: isDark ? "#b0b7cd" : "#525c7a",
  };
  const axisStroke = isDark ? "#7d86a3" : "#525c7a";

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-semibold tracking-tight">Overview</h1>
          <p className="text-sm text-ink-500 dark:text-ink-400">Here's how your shared spending is moving.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={openAddExpense} className="btn-primary"><Plus className="h-4 w-4" /> Add expense</button>
          <Link to="/groups" className="btn-secondary"><Users className="h-4 w-4" /> Create group</Link>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-3 flex flex-wrap items-center gap-2">
        <div className="text-xs font-semibold text-ink-500 dark:text-ink-400 uppercase tracking-wider pl-2 mr-2">Filters:</div>
        <select
          value={filterGroup}
          onChange={(e) => setFilterGroup(e.target.value)}
          className="input !py-1.5 !px-3 !text-xs !w-auto"
        >
          <option value="all">All Groups</option>
          {groups.map((g) => (
            <option key={g._id} value={g._id}>{g.name}</option>
          ))}
        </select>
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="input !py-1.5 !px-3 !text-xs !w-auto"
        >
          <option value="all">All Categories</option>
          <option value="Food">Food</option>
          <option value="Travel">Travel</option>
          <option value="Entertainment">Entertainment</option>
          <option value="Shopping">Shopping</option>
          <option value="Bills">Bills</option>
          <option value="Other">Other</option>
        </select>
        <select
          value={filterDate}
          onChange={(e) => setFilterDate(e.target.value)}
          className="input !py-1.5 !px-3 !text-xs !w-auto"
        >
          <option value="all">All Time</option>
          <option value="week">Last 7 Days</option>
          <option value="month">Last 30 Days</option>
        </select>
      </div>

      {/* Stats */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Total balance" value={formatINR(totals.balance)} hint="Net across all groups" icon={<Wallet className="h-4 w-4" />} accent="brand" delay={0} />
        <StatCard label="To Pay" value={formatINR(totals.toPay)} hint="Pending to pay back" icon={<ArrowUpRight className="h-4 w-4" />} accent="danger" delay={0.05} />
        <StatCard label="To Receive" value={formatINR(totals.toReceive)} hint="Pending to collect" icon={<ArrowDownLeft className="h-4 w-4" />} accent="success" delay={0.1} />
        <StatCard label="Active groups" value={loading ? "—" : totals.active} hint={loading ? "Loading…" : "With active ledgers"} icon={<Users className="h-4 w-4" />} accent="warn" delay={0.15} />
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-3 gap-4">
        <motion.div className="card p-5 lg:col-span-2" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-xs uppercase tracking-wider text-ink-500 dark:text-ink-400">You need to pay</p>
              <p className="font-display text-2xl font-bold text-rose-500 dark:text-rose-400 mt-1">
                {formatINR(totals.toPay)}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-ink-500 dark:text-ink-400">You will receive</p>
              <p className="font-display text-2xl font-bold text-emerald-500 dark:text-emerald-400 mt-1">
                {formatINR(totals.toReceive)}
              </p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={displayMonthlyStats} margin={{ left: -10, right: 8, top: 10, bottom: 0 }}>
                <defs>
                  <linearGradient id="lg" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#5b5cf6" />
                    <stop offset="100%" stopColor="#22d3ee" />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(125,134,163,.15)" vertical={false} />
                <XAxis dataKey="m" stroke={axisStroke} fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke={axisStroke} fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v}`} />
                <Tooltip cursor={false} contentStyle={tooltipContentStyle} itemStyle={tooltipItemStyle} labelStyle={tooltipLabelStyle} />
                <Line type="monotone" dataKey="v" stroke="url(#lg)" strokeWidth={3} dot={{ r: 3, fill: "#5b5cf6" }} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div className="card p-5" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <p className="text-xs uppercase tracking-wider text-ink-500 dark:text-ink-400">Categories</p>
          <p className="font-display text-lg font-semibold">Share of expenses</p>
          <div className="h-48 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={displayCategoryStats} dataKey="value" innerRadius={50} outerRadius={75} paddingAngle={3} stroke="none">
                  {displayCategoryStats.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip cursor={false} contentStyle={tooltipContentStyle} itemStyle={tooltipItemStyle} labelStyle={tooltipLabelStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-1.5 mt-1">
            {displayCategoryStats.map((c, i) => (
              <div key={c.name} className="flex items-center gap-2 text-xs">
                <span className="h-2 w-2 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                <span className="text-ink-500 dark:text-ink-400 truncate">{c.name}: {formatINR(c.value)}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* AI Insights */}
      <motion.div className="card p-5 bg-gradient-mesh" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-2 mb-3">
          <div className="h-8 w-8 rounded-lg bg-gradient-brand grid place-items-center text-white"><Sparkles className="h-4 w-4" /></div>
          <p className="font-display font-semibold">Spending insights</p>
        </div>
        {loadingInsights ? (
          <div className="flex items-center justify-center py-6 text-brand-500">
            <LoadingSpinner size={18} />
          </div>
        ) : !aiInsights || aiInsights.length === 0 ? (
          <div className="grid md:grid-cols-3 gap-3">
            {[
              "Track expenses consistently to see AI-powered spending patterns.",
              "Add expenses with descriptions for better AI categorization.",
              "View your monthly report for detailed breakdowns."
            ].map((t, i) => (
              <div key={i} className="rounded-xl bg-white/70 dark:bg-white/5 border border-ink-100 dark:border-white/10 p-4 text-sm">
                {t}
              </div>
            ))}
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-3">
            {aiInsights.slice(0, 3).map((insight, idx) => (
              <div key={idx} className="rounded-xl bg-white/70 dark:bg-white/5 border border-ink-100 dark:border-white/10 p-4 text-sm text-ink-700 dark:text-ink-200">
                {insight}
              </div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Recent transactions */}
      <motion.div className="card p-5" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center justify-between mb-3">
          <p className="font-display text-lg font-semibold">Recent transactions</p>
          <Link to="/groups" className="text-xs text-brand-500 hover:underline">View all groups</Link>
        </div>
        {filteredTransactions.length === 0 ? (
          <div className="text-center py-10 text-ink-500 dark:text-ink-400">
            <p className="font-semibold text-sm">No transactions found</p>
            <p className="text-xs mt-1">Try resetting your filters or add a new expense.</p>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-2">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-ink-500 dark:text-ink-400">
                  <th className="px-2 py-2 font-medium">Description</th>
                  <th className="px-2 py-2 font-medium">Group</th>
                  <th className="px-2 py-2 font-medium">Date</th>
                  <th className="px-2 py-2 font-medium">Paid By</th>
                  <th className="px-2 py-2 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map((t, i) => (
                  <tr key={t._id || i} className="border-t border-ink-100 dark:border-white/5 hover:bg-ink-50/60 dark:hover:bg-white/5">
                    <td className="px-2 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-base">{CATEGORY_META[t.category]?.icon || "💳"}</span>
                        <div>
                          <p className="font-medium">{t.description}</p>
                          {t.amount < 0 ? (
                            <span className="text-xs text-rose-500 bg-rose-50 dark:bg-rose-500/10 px-2 py-0.5 rounded">You need to pay</span>
                          ) : (
                            <span className="text-xs text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded">You will receive</span>
                          )}
                          <CategoryBadge category={t.category} />
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-3 text-ink-600 dark:text-ink-300">{t.group}</td>
                    <td className="px-2 py-3 text-ink-500 dark:text-ink-400">{formatDate(t.date)}</td>
                    <td className="px-2 py-3 text-ink-500 dark:text-ink-400">{t.paidBy}</td>
                    <td className="px-2 py-3 font-display font-semibold text-right">{formatINR(t.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </div>
  );
}
