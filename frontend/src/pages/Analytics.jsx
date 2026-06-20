import { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  TrendingUp,
  BrainCircuit,
  Calendar,
  Sparkles,
  PieChart as PieIcon,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Info,
  CalendarDays,
  FileSpreadsheet,
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import toast from "react-hot-toast";

import { analyticsService } from "../services/analyticsService.js";
import { aiService } from "../services/aiService.js";
import { formatINR } from "../utils/format.js";
import { useTheme } from "../hooks/useTheme.js";
import LoadingSpinner from "../components/LoadingSpinner.jsx";

const PIE_COLORS = ["#5b5cf6", "#0ea5e9", "#10b981", "#f59e0b", "#d946ef", "#f43f5e", "#94a3b8"];

export default function Analytics() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [loading, setLoading] = useState(true);
  const [trends, setTrends] = useState([]);
  const [categoryTrends, setCategoryTrends] = useState([]);
  const [aiInsights, setAiInsights] = useState(null);
  const [aiPredictions, setAiPredictions] = useState(null);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [loadingPredict, setLoadingPredict] = useState(false);

  // Monthly Report States
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [monthlyReport, setMonthlyReport] = useState(null);
  const [loadingMonthly, setLoadingMonthly] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [trendsRes, catRes] = await Promise.allSettled([
        analyticsService.spendingTrends(12),
        analyticsService.categoryTrends(6),
      ]);

      if (trendsRes.status === "fulfilled") {
        setTrends(trendsRes.value?.trends || trendsRes.value?.spendingTrends || trendsRes.value?.data || []);
      }
      if (catRes.status === "fulfilled") {
        setCategoryTrends(catRes.value?.trends || catRes.value?.categoryTrends || catRes.value?.data || []);
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to load analytics data");
    } finally {
      setLoading(false);
    }
  };

  const loadMonthlyReport = async () => {
    setLoadingMonthly(true);
    try {
      const res = await analyticsService.monthlyReport(selectedYear, selectedMonth);
      setMonthlyReport(res?.report || res?.data || null);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load monthly report");
    } finally {
      setLoadingMonthly(false);
    }
  };

  const loadAiInsights = async () => {
    setLoadingInsights(true);
    try {
      const res = await aiService.insights();
      setAiInsights(res?.insights || res?.data || res);
    } catch (err) {
      console.error(err);
      toast.error("AI service is currently busy. Please try again later.");
    } finally {
      setLoadingInsights(false);
    }
  };

  const loadAiPredictions = async () => {
    setLoadingPredict(true);
    try {
      const res = await aiService.predict();
      setAiPredictions(res?.prediction || res?.predictions || res?.data || res);
    } catch (err) {
      console.error(err);
      toast.error("AI prediction is currently unavailable.");
    } finally {
      setLoadingPredict(false);
    }
  };

  useEffect(() => {
    loadData();
    loadMonthlyReport();
  }, []);

  useEffect(() => {
    loadMonthlyReport();
  }, [selectedYear, selectedMonth]);

  const tooltipContentStyle = {
    background: isDark ? "rgba(13, 16, 31, 0.95)" : "#ffffff",
    border: isDark ? "1px solid rgba(255, 255, 255, 0.08)" : "1px solid rgba(0, 0, 0, 0.08)",
    borderRadius: "12px",
    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
  };
  const tooltipItemStyle = { color: isDark ? "#f6f7fb" : "#0d101f" };
  const tooltipLabelStyle = { color: isDark ? "#b0b7cd" : "#525c7a" };
  const axisStroke = isDark ? "#7d86a3" : "#525c7a";

  const chartTrendsData = trends.map((t) => ({
    name: t._id || t.month,
    Amount: t.total || t.totalAmount || 0,
    Expenses: t.count || 0,
  }));

  // Map category trends for bar chart
  const categoryBarData = useMemo(() => {
    if (!categoryTrends || categoryTrends.length === 0) return [];
    // Group by category
    const catMap = {};
    categoryTrends.forEach((t) => {
      const cat = t._id?.category || t._id || t.category;
      catMap[cat] = (catMap[cat] || 0) + (t.total || t.totalAmount || 0);
    });
    return Object.entries(catMap).map(([name, value]) => ({ _id: name, totalAmount: parseFloat(value.toFixed(2)) }));
  }, [categoryTrends]);

  const pieData = (monthlyReport?.categories || monthlyReport?.categoryBreakdown || []).map((c) => ({
    name: c.category || c.name,
    value: c.totalAmount || c.total || 0,
  }));

  if (loading) {
    return (
      <div className="grid place-items-center py-24 text-ink-400">
        <LoadingSpinner size={28} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-semibold tracking-tight">Analytics</h1>
          <p className="text-sm text-ink-500 dark:text-ink-400">Deep spending analysis and AI forecasting.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={loadAiInsights}
            disabled={loadingInsights}
            className="btn-secondary !bg-brand-50 hover:!bg-brand-100 dark:!bg-brand-950/20 dark:hover:!bg-brand-950/30 !text-brand-500 flex items-center gap-1.5"
          >
            <Sparkles className="h-4 w-4" />
            {loadingInsights ? "Analyzing..." : "Get AI Insights"}
          </button>
          <button
            onClick={loadAiPredictions}
            disabled={loadingPredict}
            className="btn-primary flex items-center gap-1.5"
          >
            <BrainCircuit className="h-4 w-4" />
            {loadingPredict ? "Predicting..." : "AI Expense Forecast"}
          </button>
        </div>
      </div>

      {/* AI Panel */}
      <AnimatePresence>
        {(aiInsights || aiPredictions) && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="grid md:grid-cols-2 gap-4"
          >
            {aiInsights && (
              <div className="card p-5 border border-brand-200 dark:border-brand-900/30 bg-brand-50/20 dark:bg-brand-950/5 relative overflow-hidden">
                <div className="absolute right-4 top-4 text-brand-500/20"><Sparkles className="h-16 w-16" /></div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="h-7 w-7 rounded-lg bg-gradient-brand text-white grid place-items-center"><Sparkles className="h-4 w-4" /></div>
                  <p className="font-display font-semibold text-ink-900 dark:text-white">AI Spending Insights</p>
                </div>
                <div className="space-y-2 text-sm text-ink-600 dark:text-ink-300">
                  {typeof aiInsights === "string" ? (
                    <p className="whitespace-pre-wrap">{aiInsights}</p>
                  ) : Array.isArray(aiInsights) ? (
                    <ul className="list-disc pl-4 space-y-1">
                      {aiInsights.map((insight, idx) => <li key={idx}>{insight}</li>)}
                    </ul>
                  ) : (
                    <div className="space-y-2">
                      {aiInsights.summary && <p className="font-medium text-ink-800 dark:text-ink-100">{aiInsights.summary}</p>}
                      {aiInsights.tips && (
                        <ul className="list-disc pl-4 space-y-1">
                          {aiInsights.tips.map((tip, idx) => <li key={idx}>{tip}</li>)}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {aiPredictions && (
              <div className="card p-5 border border-brand-200 dark:border-brand-900/30 bg-brand-50/20 dark:bg-brand-950/5 relative overflow-hidden">
                <div className="absolute right-4 top-4 text-brand-500/20"><BrainCircuit className="h-16 w-16" /></div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="h-7 w-7 rounded-lg bg-indigo-600 text-white grid place-items-center"><BrainCircuit className="h-4 w-4" /></div>
                  <p className="font-display font-semibold text-ink-900 dark:text-white">AI Spending Forecast</p>
                </div>
                <div className="space-y-3 text-sm text-ink-600 dark:text-ink-300">
                  {typeof aiPredictions === "string" ? (
                    <p className="whitespace-pre-wrap">{aiPredictions}</p>
                  ) : aiPredictions.forecast ? (
                    <div>
                      <p className="mb-2">{aiPredictions.summary || "Based on your spending habits, here is the upcoming billing cycle prediction:"}</p>
                      <div className="grid grid-cols-2 gap-2 mt-2">
                        {Object.entries(aiPredictions.forecast).map(([cat, val]) => (
                          <div key={cat} className="p-2 rounded-xl bg-white/50 dark:bg-white/5 border border-ink-100 dark:border-white/10 flex justify-between">
                            <span className="font-medium">{cat}</span>
                            <span className="font-semibold text-brand-500">{formatINR(Number(val))}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {aiPredictions.predicted !== undefined && (
                        <div className="p-3 rounded-xl bg-white/50 dark:bg-white/5 border border-ink-100 dark:border-white/10">
                          <span className="text-xs text-ink-500">Predicted Next Month</span>
                          <p className="font-display text-xl font-bold text-brand-500 mt-1">{formatINR(aiPredictions.predicted)}</p>
                        </div>
                      )}
                      {aiPredictions.confidence && (
                        <p className="text-xs">
                          Confidence: <span className={`font-semibold ${aiPredictions.confidence === 'high' ? 'text-emerald-500' : aiPredictions.confidence === 'medium' ? 'text-amber-500' : 'text-ink-400'}`}>{aiPredictions.confidence}</span>
                        </p>
                      )}
                      {aiPredictions.message && <p className="text-xs text-ink-500">{aiPredictions.message}</p>}
                      {aiPredictions.history && aiPredictions.history.length > 0 && (
                        <div className="space-y-1">
                          <span className="text-xs font-semibold text-ink-500">Monthly History</span>
                          {aiPredictions.history.map((h, i) => (
                            <div key={i} className="flex justify-between text-xs p-2 rounded-lg bg-white/30 dark:bg-white/5">
                              <span>{h._id}</span>
                              <span className="font-semibold">{formatINR(parseFloat(h.total.toFixed(2)))}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Graphs */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Spending Trend Area Chart */}
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-ink-500 dark:text-ink-400">Overview</p>
              <h2 className="font-display text-lg font-semibold">Overall Spending History</h2>
            </div>
            <Activity className="h-5 w-5 text-ink-400" />
          </div>
          <div className="h-72">
            {chartTrendsData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center">
                <Info className="h-8 w-8 text-ink-300 mb-2" />
                <p className="text-sm font-semibold">No spending trends data</p>
                <p className="text-xs text-ink-400">Add group expenses to populate this graph.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartTrendsData} margin={{ left: -10, right: 8, top: 10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="areaColor" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#5b5cf6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#5b5cf6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(125,134,163,.15)" vertical={false} />
                  <XAxis dataKey="name" stroke={axisStroke} fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke={axisStroke} fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip contentStyle={tooltipContentStyle} itemStyle={tooltipItemStyle} labelStyle={tooltipLabelStyle} />
                  <Area type="monotone" dataKey="Amount" stroke="#5b5cf6" strokeWidth={3} fillOpacity={1} fill="url(#areaColor)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Category Share Trends (Bar chart) */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-ink-500 dark:text-ink-400">Historical</p>
              <h2 className="font-display text-lg font-semibold">Category Breakdown</h2>
            </div>
            <PieIcon className="h-5 w-5 text-ink-400" />
          </div>
          <div className="h-72">
            {categoryBarData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center">
                <Info className="h-8 w-8 text-ink-300 mb-2" />
                <p className="text-sm font-semibold">No category breakdown data</p>
                <p className="text-xs text-ink-400">Category details will appear once groups have transactions.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryBarData} margin={{ left: -10, right: 8, top: 10, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(125,134,163,.15)" vertical={false} />
                  <XAxis dataKey="_id" stroke={axisStroke} fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke={axisStroke} fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip contentStyle={tooltipContentStyle} itemStyle={tooltipItemStyle} labelStyle={tooltipLabelStyle} />
                  <Bar dataKey="totalAmount" fill="#0ea5e9" radius={[6, 6, 0, 0]} name="Spent" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Monthly Report Module */}
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-lg font-semibold">Monthly Expense Statement</h2>
            <p className="text-xs text-ink-500 dark:text-ink-400">Detail report of specific month shares.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {/* Year Selector */}
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="input !py-1.5 !px-3 !text-xs !w-auto"
            >
              {[2024, 2025, 2026, 2027].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
            {/* Month Selector */}
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="input !py-1.5 !px-3 !text-xs !w-auto"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  {new Date(2026, m - 1).toLocaleString("default", { month: "long" })}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loadingMonthly ? (
          <div className="flex items-center justify-center py-12 text-ink-400">
            <LoadingSpinner size={20} />
          </div>
        ) : !monthlyReport || (!monthlyReport.totalSpent && !monthlyReport.expenseCount) ? (
          <div className="py-12 text-center text-ink-500">
            <Calendar className="h-10 w-10 text-ink-300 mx-auto mb-2" />
            <p className="text-sm font-semibold">No report available for this month</p>
            <p className="text-xs">Try selecting a different billing cycle.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-4">
              {/* Stat Boxes */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-brand-50/50 dark:bg-white/5 border border-brand-100 dark:border-white/10">
                  <span className="text-xs text-ink-500 dark:text-ink-400">Total Spent this Month</span>
                  <p className="font-display text-2xl font-bold text-brand-600 dark:text-brand-400 mt-1">
                    {formatINR(monthlyReport.totalSpent || 0)}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-white/5 border border-emerald-100 dark:border-white/10">
                  <span className="text-xs text-ink-500 dark:text-ink-400">Total Transactions</span>
                  <p className="font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                    {monthlyReport.transactionCount || monthlyReport.expenseCount || 0}
                  </p>
                </div>
              </div>

              {/* Table of Categories */}
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-wider text-ink-500 dark:text-ink-400 border-b border-ink-100 dark:border-white/5">
                      <th className="py-2 font-medium">Category</th>
                      <th className="py-2 font-medium text-center">Tx Count</th>
                      <th className="py-2 font-medium text-right">Total Spent</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(monthlyReport.categories || monthlyReport.categoryBreakdown || []).map((cat, idx) => (
                      <tr key={idx} className="border-b border-ink-100 dark:border-white/5 last:border-0">
                        <td className="py-3 font-medium flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                          />
                          {cat.category || cat.name}
                        </td>
                        <td className="py-3 text-center text-ink-500">{cat.count}</td>
                        <td className="py-3 font-semibold text-right font-display">{formatINR(cat.totalAmount || cat.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pie Chart of Monthly Breakup */}
            <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-ink-50/50 dark:bg-white/5 border border-ink-100 dark:border-white/10">
              <span className="text-xs font-semibold text-ink-500 mb-2">Category Ratio</span>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      innerRadius={45}
                      outerRadius={65}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {pieData.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipContentStyle} itemStyle={tooltipItemStyle} labelStyle={tooltipLabelStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 justify-center mt-2">
                {pieData.map((item, idx) => (
                  <span key={idx} className="text-[10px] flex items-center gap-1">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                    />
                    {item.name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
