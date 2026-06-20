import { useEffect, useMemo, useState } from "react";
import { useParams, Link, useOutletContext, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Plus,
  UserPlus,
  Check,
  X,
  Wallet,
  Trash2,
  Clock,
  CheckCheck,
  TrendingUp,
  Activity,
  FileSpreadsheet,
  AlertCircle,
  HelpCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from "recharts";
import { useTheme } from "../hooks/useTheme.js";

import { groupService } from "../services/groupService.js";
import { expenseService } from "../services/expenseService.js";
import { settlementService } from "../services/settlementService.js";
import ExpenseModal from "../components/ExpenseModal.jsx";
import SettleModal from "../components/SettleModal.jsx";
import ConfirmModal from "../components/ConfirmModal.jsx";
import ExpenseCard from "../components/ExpenseCard.jsx";
import LoadingSpinner from "../components/LoadingSpinner.jsx";
import Pagination from "../components/Pagination.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { formatINR, initials, avatarColor, formatDate } from "../utils/format.js";

export default function GroupDetails() {
  const { groupId } = useParams();
  const { searchQuery } = useOutletContext() || {};
  const { theme } = useTheme();
  const navigate = useNavigate();

  // Core details
  const [group, setGroup] = useState(null);
  const [balances, setBalances] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal controls
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [memberOpen, setMemberOpen] = useState(false);
  const [settleOpen, setSettleOpen] = useState(false);

  // Tab controls: 'expenses' | 'settlements'
  const [activeTab, setActiveTab] = useState("expenses");

  // Expenses Tab State
  const [expenses, setExpenses] = useState([]);
  const [loadingExpenses, setLoadingExpenses] = useState(false);
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterDate, setFilterDate] = useState("all");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [expenseToEdit, setExpenseToEdit] = useState(null);

  // Settlements Tab State
  const [loadingSettlements, setLoadingSettlements] = useState(false);
  const [settlementHistory, setSettlementHistory] = useState([]);
  const [settlementPage, setSettlementPage] = useState(1);
  const [hasMoreSettlements, setHasMoreSettlements] = useState(false);

  // Confirm Modal state
  const [confirmConfig, setConfirmConfig] = useState({ open: false, title: "", message: "", onConfirm: null });

  const [settlementPages, setSettlementPages] = useState(1);
  const [settlementTotal, setSettlementTotal] = useState(0);
  const [optimizedDebts, setOptimizedDebts] = useState([]);
  const [settlementReport, setSettlementReport] = useState(null);
  const [prefilledSettlement, setPrefilledSettlement] = useState(null);

  const loadGroupAndBalances = async () => {
    try {
      const [gRes, bRes] = await Promise.all([
        groupService.get(groupId),
        expenseService.balances(groupId),
      ]);
      setGroup(gRes?.group || gRes?.data || gRes);
      setBalances(bRes?.balances || bRes?.data || {});
    } catch (err) {
      console.error(err);
      toast.error("Failed to load group details");
    }
  };

  const loadExpenses = async () => {
    setLoadingExpenses(true);
    try {
      const categoryParam = filterCategory !== "all" ? filterCategory : undefined;
      let startDate, endDate;
      if (filterDate !== "all") {
        const now = new Date();
        if (filterDate === "week") {
          startDate = new Date(now.setDate(now.getDate() - 7)).toISOString();
        } else if (filterDate === "month") {
          startDate = new Date(now.setDate(now.getDate() - 30)).toISOString();
        }
      }

      const res = await expenseService.listByGroup(groupId, {
        page,
        limit: 10,
        category: categoryParam,
        startDate,
        endDate,
      });

      setExpenses(res?.expenses || []);
      setPages(res?.pagination?.pages || 1);
      setTotal(res?.pagination?.total || 0);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load expenses");
    } finally {
      setLoadingExpenses(false);
    }
  };

  const loadSettlements = async () => {
    setLoadingSettlements(true);
    try {
      const [historyRes, optRes, reportRes] = await Promise.all([
        settlementService.history(groupId, { page: settlementPage, limit: 10 }),
        settlementService.optimized(groupId),
        settlementService.report(groupId),
      ]);

      setSettlementHistory(historyRes?.settlements || []);
      setSettlementPages(historyRes?.pagination?.pages || 1);
      setSettlementTotal(historyRes?.pagination?.total || 0);
      setOptimizedDebts(optRes?.transactions || []);
      setSettlementReport(reportRes?.report || null);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load settlement information");
    } finally {
      setLoadingSettlements(false);
    }
  };

  const loadAll = async () => {
    setLoading(true);
    await loadGroupAndBalances();
    await Promise.all([loadExpenses(), loadSettlements()]);
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, [groupId]);

  useEffect(() => {
    loadExpenses();
  }, [page, filterCategory, filterDate]);

  useEffect(() => {
    loadSettlements();
  }, [settlementPage]);

  const handleDeleteGroup = async () => {
    setConfirmConfig({
      open: true,
      title: "Delete Group",
      message: `Are you sure you want to delete "${group?.name}"? This action is permanent and deletes all balances.`,
      onConfirm: async () => {
        try {
          await groupService.delete(groupId);
          toast.success("Group deleted successfully");
          navigate("/groups");
        } catch (err) {
          toast.error(err?.response?.data?.message || "Failed to delete group");
        }
      }
    });
  };

  const handleDeleteExpense = async (expenseId) => {
    setConfirmConfig({
      open: true,
      title: "Delete Expense",
      message: "Are you sure you want to delete this expense? This will update group balances.",
      onConfirm: async () => {
        try {
          await expenseService.delete(expenseId);
          toast.success("Expense deleted successfully");
          loadAll();
        } catch (err) {
          toast.error(err?.response?.data?.message || "Failed to delete expense");
        }
      }
    });
  };

  const handleEditExpenseClick = (exp) => {
    setExpenseToEdit(exp);
    setExpenseOpen(true);
  };

  const handleOpenSettlePrefilled = (debt) => {
    setPrefilledSettlement({
      fromId: debt.fromId,
      toId: debt.toId,
      amount: debt.amount,
    });
    setSettleOpen(true);
  };

  const handleConfirmSettlement = async (settlementId) => {
    try {
      await settlementService.confirm(settlementId);
      toast.success("Settlement confirmed!");
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to confirm settlement");
    }
  };

  const handleExportCSV = async () => {
    try {
      const blob = await expenseService.exportCSV(groupId);
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `group_${groupId}_expenses.csv`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      toast.success("Export successful!");
    } catch (err) {
      toast.error("Failed to export CSV");
    }
  };

  const filteredExpenses = useMemo(() => {
    let e = [...expenses];
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      e = e.filter(
        (x) =>
          x.description?.toLowerCase().includes(q) ||
          x.category?.toLowerCase().includes(q)
      );
    }
    return e;
  }, [expenses, searchQuery]);

  // Aggregate Category Chart Data
  const barData = useMemo(() => {
    const m = {};
    expenses.forEach((e) => {
      const k = e.category || "Other";
      m[k] = (m[k] || 0) + Number(e.amount || 0);
    });
    return Object.entries(m).map(([name, value]) => ({ name, value }));
  }, [expenses]);

  const hasSpending = useMemo(() => barData.some((b) => b.value > 0), [barData]);

  const totalSpentAllTime = useMemo(() => {
    if (!group) return 0;
    // We could either sum up total from backend report or show running total.
    return settlementReport?.totalSettledAmount || 0;
  }, [settlementReport, group]);

  if (loading) {
    return (
      <div className="grid place-items-center py-24 text-ink-400">
        <LoadingSpinner size={28} />
      </div>
    );
  }

  if (!group) {
    return (
      <div className="card p-10 text-center">
        <p className="font-display text-lg font-semibold">Group not found</p>
        <Link to="/groups" className="btn-secondary mt-4 inline-flex">
          <ArrowLeft className="h-4 w-4" /> Back to groups
        </Link>
      </div>
    );
  }

  const members = group.members || [];
  const isDark = theme === "dark";

  const tooltipContentStyle = {
    background: isDark ? "rgba(13, 16, 31, 0.95)" : "#ffffff",
    border: isDark ? "1px solid rgba(255, 255, 255, 0.08)" : "1px solid rgba(0, 0, 0, 0.08)",
    borderRadius: "12px",
    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
  };
  const tooltipItemStyle = { color: isDark ? "#f6f7fb" : "#0d101f" };
  const tooltipLabelStyle = { color: isDark ? "#b0b7cd" : "#525c7a" };
  const axisStroke = isDark ? "#7d86a3" : "#525c7a";

  return (
    <div className="space-y-6">
      <Link to="/groups" className="btn-ghost !px-2 !py-1 text-xs">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to groups
      </Link>

      {/* Header Banner */}
      <div className="card p-6 relative overflow-hidden">
        <div className="absolute inset-x-0 -top-24 h-48 bg-gradient-mesh opacity-60 pointer-events-none" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-tight">{group.name}</h1>
            {group.description && <p className="text-sm text-ink-500 dark:text-ink-400 mt-1">{group.description}</p>}
            <p className="text-xs text-ink-400 dark:text-ink-500 mt-2">
              {members.length} members · {total} active transactions
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                setExpenseToEdit(null);
                setExpenseOpen(true);
              }}
              className="btn-primary"
            >
              <Plus className="h-4 w-4" /> Add expense
            </button>
            <button onClick={() => setMemberOpen(true)} className="btn-secondary">
              <UserPlus className="h-4 w-4" /> Invite member
            </button>
            <button
              onClick={() => {
                setPrefilledSettlement(null);
                setSettleOpen(true);
              }}
              className="btn-ghost"
            >
              <Wallet className="h-4 w-4" /> Settle balances
            </button>
            {group.createdBy?._id === group.createdBy || group.createdBy?.email ? (
              <button
                onClick={handleDeleteGroup}
                className="btn-ghost !text-rose-500 hover:!bg-rose-50 dark:hover:!bg-rose-950/20"
              >
                <Trash2 className="h-4 w-4" /> Delete group
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Members Balance Card */}
        <div className="card p-5">
          <h2 className="font-display font-semibold flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-brand-500" />
            Ledges & Balances
          </h2>
          <div className="mt-4 space-y-3.5">
            {members.map((m) => {
              const bal = balances[m._id]?.net || 0;
              return (
                <div key={m._id} className="flex items-center gap-3">
                  <div
                    className={`h-9 w-9 rounded-full bg-gradient-to-br ${avatarColor(
                      m.name || m.email || "U"
                    )} text-white grid place-items-center text-xs font-semibold`}
                  >
                    {initials(m.name || m.email || "U")}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate text-ink-900 dark:text-white">
                      {m.name || m.email}
                    </p>
                    <p className="text-[10px] text-ink-500 truncate">{m.email}</p>
                  </div>
                  <p
                    className={`text-sm font-semibold font-display ${
                      bal >= 0.01 ? "text-emerald-500" : bal <= -0.01 ? "text-rose-500" : "text-ink-400"
                    }`}
                  >
                    {bal >= 0.01 ? `+${formatINR(bal)}` : bal <= -0.01 ? `-${formatINR(Math.abs(bal))}` : "Settled"}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Categories aggregate chart */}
        <div className="card p-5 lg:col-span-2">
          <h2 className="font-display font-semibold flex items-center gap-2">
            <Activity className="h-4 w-4 text-cyan-500" /> Spending share by category (Current Page)
          </h2>
          <div className="h-48 mt-4">
            {!hasSpending ? (
              <div className="h-full flex flex-col items-center justify-center bg-ink-50/50 dark:bg-white/5 border border-dashed border-ink-200 dark:border-white/10 rounded-2xl p-6 text-center">
                <p className="text-sm font-semibold text-ink-600 dark:text-ink-300">No spending data yet</p>
                <p className="text-xs text-ink-400 dark:text-ink-500 mt-1">Add expenses to view category breakdown.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ left: -10, right: 8, top: 10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#5b5cf6" stopOpacity={0.8} />
                      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.2} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(125,134,163,.15)" vertical={false} />
                  <XAxis dataKey="name" stroke={axisStroke} fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke={axisStroke} fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip cursor={false} contentStyle={tooltipContentStyle} itemStyle={tooltipItemStyle} labelStyle={tooltipLabelStyle} />
                  <Bar dataKey="value" fill="url(#bg)" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Tabs Menu */}
      <div className="border-b border-ink-100 dark:border-white/5 flex gap-6">
        <button
          onClick={() => setActiveTab("expenses")}
          className={`py-3 text-sm font-semibold relative transition ${
            activeTab === "expenses" ? "text-brand-500" : "text-ink-500 hover:text-ink-800 dark:hover:text-ink-200"
          }`}
        >
          Expenses Feed
          {activeTab === "expenses" && (
            <motion.div layoutId="active-tab" className="absolute bottom-0 inset-x-0 h-0.5 bg-brand-500" />
          )}
        </button>
        <button
          onClick={() => setActiveTab("settlements")}
          className={`py-3 text-sm font-semibold relative transition ${
            activeTab === "settlements" ? "text-brand-500" : "text-ink-500 hover:text-ink-800 dark:hover:text-ink-200"
          }`}
        >
          Settlements & simplification
          {activeTab === "settlements" && (
            <motion.div layoutId="active-tab" className="absolute bottom-0 inset-x-0 h-0.5 bg-brand-500" />
          )}
        </button>
      </div>

      {/* Tab Contents */}
      <div>
        {activeTab === "expenses" ? (
          <div className="space-y-4">
            {/* Filter Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-base font-semibold">Timeline</h3>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={filterCategory}
                  onChange={(e) => {
                    setFilterCategory(e.target.value);
                    setPage(1);
                  }}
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
                  onChange={(e) => {
                    setFilterDate(e.target.value);
                    setPage(1);
                  }}
                  className="input !py-1.5 !px-3 !text-xs !w-auto"
                >
                  <option value="all">All Time</option>
                  <option value="week">Last 7 Days</option>
                  <option value="month">Last 30 Days</option>
                </select>
                <button
                  onClick={handleExportCSV}
                  className="btn-ghost !py-1.5 !px-3 !text-xs border border-ink-200 dark:border-white/10 ml-2"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 mr-1 inline-block" />
                  Export CSV
                </button>
              </div>
            </div>

            {loadingExpenses ? (
              <div className="flex items-center justify-center py-12 text-ink-400">
                <LoadingSpinner size={20} />
              </div>
            ) : filteredExpenses.length === 0 ? (
              <EmptyState
                icon={<AlertCircle className="h-8 w-8 text-ink-400" />}
                title="No expenses found"
                description="Try modifying filters or add a new expense to get started."
              />
            ) : (
              <div className="space-y-3">
                {filteredExpenses.map((e) => {
                  const payer = members.find((m) => m._id === (e.paidBy?._id || e.paidBy));
                  return (
                    <div key={e._id} className="relative group">
                      {e.editHistory?.length > 0 && (
                        <div className="absolute top-2 right-24 z-10 text-[9px] text-ink-400 bg-ink-100 dark:bg-white/5 px-1.5 py-0.5 rounded flex items-center gap-1">
                          <Clock className="h-2.5 w-2.5" /> Edited
                        </div>
                      )}
                      <ExpenseCard
                        expense={{
                          description: e.description,
                          amount: e.amount,
                          category: e.category || "Other",
                          paidBy: payer?.name || payer?.email || "—",
                          date: e.createdAt || e.date,
                          status: e.isDeleted ? "Deleted" : "Active",
                        }}
                        onEdit={() => handleEditExpenseClick(e)}
                        onDelete={() => handleDeleteExpense(e._id)}
                      />
                    </div>
                  );
                })}

                {/* Pagination */}
                <div className="pt-2">
                  <Pagination page={page} pages={pages} total={total} onPageChange={setPage} />
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-6">
            {/* Left/Middle: Payment simplification and settlement history */}
            <div className="md:col-span-2 space-y-6">
              {/* Payment Simplification */}
              <div className="card p-5">
                <h3 className="font-display font-semibold mb-3 flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-brand-500" />
                  AI Payment Simplification
                </h3>
                <p className="text-xs text-ink-500 dark:text-ink-400 mb-4">
                  Our graph-simplification matches positive/negative ledger nodes to clear balances with minimal transactions.
                </p>

                {optimizedDebts.length === 0 ? (
                  <div className="p-4 text-center border border-dashed border-ink-150 dark:border-white/5 rounded-2xl bg-ink-50/20 dark:bg-white/5 text-ink-500 text-xs">
                    🍻 Group is fully settled! No payments needed.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {optimizedDebts.map((debt, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl border border-ink-100 dark:border-white/5 bg-white dark:bg-ink-900/40 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-medium text-rose-500">{debt.fromName}</span>
                          <span className="text-ink-400">pays</span>
                          <span className="font-medium text-emerald-500">{debt.toName}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-display font-semibold text-sm">
                            {formatINR(debt.amount)}
                          </span>
                          <button
                            onClick={() => handleOpenSettlePrefilled(debt)}
                            className="btn-secondary !py-1 !px-2.5 !text-[11px] flex items-center gap-1"
                          >
                            <Wallet className="h-3 w-3" /> Record
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Settlement History */}
              <div className="space-y-3">
                <h3 className="font-display text-base font-semibold">Settlement Ledger Log</h3>
                {loadingSettlements ? (
                  <div className="flex items-center justify-center py-6">
                    <LoadingSpinner size={16} />
                  </div>
                ) : settlementHistory.length === 0 ? (
                  <div className="card p-6 text-center text-ink-400 text-xs">
                    No recorded settlements.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {settlementHistory.map((sh) => {
                      const fromUser = sh.paidBy?.name || sh.paidBy?.email || "Someone";
                      const toUser = sh.paidTo?.name || sh.paidTo?.email || "Someone";
                      return (
                        <div
                          key={sh._id}
                          className="card p-4 flex items-center justify-between border border-ink-100 dark:border-white/5 bg-white dark:bg-ink-900/60 transition"
                        >
                          <div className="flex items-start gap-3">
                            <div className="h-9 w-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 text-emerald-500 grid place-items-center">
                              <CheckCheck className="h-4.5 w-4.5" />
                            </div>
                            <div>
                              <p className="text-xs font-semibold">
                                {fromUser} settled with {toUser}
                              </p>
                              {sh.note && <p className="text-[10px] text-ink-400 mt-0.5">{sh.note}</p>}
                              <p className="text-[9px] text-ink-400 mt-1">
                                {formatDate(sh.createdAt || sh.confirmedAt)}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-display font-semibold text-xs">
                              {formatINR(sh.amount)}
                            </p>
                            <span
                              className={`text-[9px] px-1.5 py-0.5 rounded-full ${
                                sh.status === "confirmed"
                                  ? "bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600"
                                  : "bg-amber-100 dark:bg-amber-950/40 text-amber-600"
                              }`}
                            >
                              {sh.status}
                            </span>
                            {sh.status === "pending" && sh.paidTo?._id === group.members?.[0]?._id && (
                              <button
                                onClick={() => handleConfirmSettlement(sh._id)}
                                className="block mt-2 text-[10px] btn-primary !py-0.5 !px-2"
                              >
                                Confirm
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    <Pagination
                      page={settlementPage}
                      pages={settlementPages}
                      total={settlementTotal}
                      onPageChange={setSettlementPage}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Right Side: Settlement Reports Summary */}
            <div className="card p-5 h-fit space-y-4">
              <h3 className="font-display font-semibold flex items-center gap-1.5">
                <FileSpreadsheet className="h-4 w-4 text-indigo-500" />
                Settlement Stats
              </h3>
              {settlementReport ? (
                <div className="space-y-3.5 text-sm">
                  <div className="p-3 rounded-xl bg-ink-50/50 dark:bg-white/5 border border-ink-100 dark:border-white/10">
                    <span className="text-xs text-ink-500">Total Settled Amount</span>
                    <p className="font-display text-xl font-bold text-ink-900 dark:text-white mt-1">
                      {formatINR(settlementReport.totalSettledAmount)}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-ink-50/50 dark:bg-white/5 border border-ink-100 dark:border-white/10">
                    <span className="text-xs text-ink-500">Total Transactions recorded</span>
                    <p className="font-display text-xl font-bold text-ink-900 dark:text-white mt-1">
                      {settlementReport.totalSettlements}
                    </p>
                  </div>
                  {settlementReport.statusBreakdown && (
                    <div className="space-y-1.5 pt-2">
                      <span className="text-xs font-semibold text-ink-500">Confirmation Stats</span>
                      <div className="flex justify-between text-xs border-b border-ink-50 dark:border-white/5 pb-1">
                        <span>Confirmed:</span>
                        <span className="font-semibold text-emerald-500">
                          {settlementReport.statusBreakdown.confirmed || 0}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs border-b border-ink-50 dark:border-white/5 pb-1">
                        <span>Pending confirmation:</span>
                        <span className="font-semibold text-amber-500">
                          {settlementReport.statusBreakdown.pending || 0}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center text-xs text-ink-400">Loading statistics…</div>
              )}
            </div>
          </div>
        )}
      </div>

      <ExpenseModal
        open={expenseOpen}
        onClose={() => {
          setExpenseOpen(false);
          setExpenseToEdit(null);
        }}
        group={group}
        onCreated={loadAll}
        expenseToEdit={expenseToEdit}
      />
      <AddMemberModal open={memberOpen} onClose={() => setMemberOpen(false)} groupId={groupId} onAdded={loadAll} />
      <SettleModal
        open={settleOpen}
        onClose={() => {
          setSettleOpen(false);
          setPrefilledSettlement(null);
        }}
        group={group}
        balances={balances}
        onSettled={loadAll}
        prefilled={prefilledSettlement}
      />
      <ConfirmModal
        open={confirmConfig.open}
        title={confirmConfig.title}
        message={confirmConfig.message}
        onConfirm={confirmConfig.onConfirm}
        onCancel={() => setConfirmConfig({ ...confirmConfig, open: false })}
        confirmText="Delete"
        isDanger={true}
      />
    </div>
  );
}

function AddMemberModal({ open, onClose, groupId, onAdded }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return toast.error("Email required");
    setLoading(true);
    try {
      await groupService.addMember(groupId, { email: email.trim() });
      toast.success("Member added successfully");
      setEmail("");
      onAdded?.();
      onClose?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to add member");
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
          onClick={onClose}
        >
          <motion.form
            onSubmit={submit}
            onClick={(e) => e.stopPropagation()}
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 12, opacity: 0 }}
            className="card w-full max-w-md p-6 relative"
          >
            <button type="button" onClick={onClose} className="absolute right-4 top-4 btn-ghost !p-2">
              <X className="h-4 w-4" />
            </button>
            <h2 className="font-display text-lg font-semibold">Add member</h2>
            <p className="text-xs text-ink-500 dark:text-ink-400 mt-1">
              Invite by email — they must have an account.
            </p>
            <input
              className="input mt-5"
              placeholder="friend@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
            />
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={onClose} className="btn-ghost">
                Cancel
              </button>
              <button disabled={loading} className="btn-primary">
                {loading ? <LoadingSpinner size={16} /> : <Check className="h-4 w-4" />} Add
              </button>
            </div>
          </motion.form>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
