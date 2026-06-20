import { useState, useEffect, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Check, Wallet, ArrowRight } from "lucide-react";
import toast from "react-hot-toast";
import LoadingSpinner from "./LoadingSpinner.jsx";
import { settlementService } from "../services/settlementService.js";
import { formatINR } from "../utils/format.js";

// Debt simplification algorithm (greedy matching)
function resolveDebts(balances = {}) {
  const debtors = [];
  const creditors = [];

  for (const [userId, data] of Object.entries(balances)) {
    if (data.net < 0) {
      debtors.push({ userId, name: data.name, net: data.net });
    } else if (data.net > 0) {
      creditors.push({ userId, name: data.name, net: data.net });
    }
  }

  debtors.sort((a, b) => a.net - b.net);
  creditors.sort((a, b) => b.net - a.net);

  const transactions = [];
  let i = 0, j = 0;
  const dList = debtors.map((d) => ({ ...d, net: Math.abs(d.net) }));
  const cList = creditors.map((c) => ({ ...c, net: c.net }));

  while (i < dList.length && j < cList.length) {
    const debtor = dList[i];
    const creditor = cList[j];
    if (debtor.net < 0.01) { i++; continue; }
    if (creditor.net < 0.01) { j++; continue; }

    const amount = Math.min(debtor.net, creditor.net);
    transactions.push({
      fromId: debtor.userId,
      fromName: debtor.name,
      toId: creditor.userId,
      toName: creditor.name,
      amount: parseFloat(amount.toFixed(2)),
    });
    debtor.net -= amount;
    creditor.net -= amount;
    if (debtor.net < 0.01) i++;
    if (creditor.net < 0.01) j++;
  }
  return transactions;
}

export default function SettleModal({ open, onClose, group, balances, onSettled, prefilled }) {
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState("suggested");
  const [debtorId, setDebtorId] = useState("");
  const [creditorId, setCreditorId] = useState("");
  const [amount, setAmount] = useState("");

  const members = group?.members || [];

  const suggestedDebts = useMemo(() => {
    if (!balances) return [];
    return resolveDebts(balances);
  }, [balances]);

  // Pre-populate input fields, prioritizing prefilled parameter
  useEffect(() => {
    if (open) {
      if (prefilled) {
        setDebtorId(prefilled.fromId || "");
        setCreditorId(prefilled.toId || "");
        setAmount(prefilled.amount?.toString() || "");
        setActiveTab("manual"); // Switch to manual tab to show form details
      } else if (members.length > 1) {
        setDebtorId(members[0]?._id || "");
        setCreditorId(members[1]?._id || "");
        setAmount("");
        setActiveTab("suggested");
      }
    }
  }, [open, prefilled, members]);

  // Now uses the Settlement API instead of creating fake expenses
  const handleSettle = async (fromId, toId, settleAmount) => {
    if (!fromId || !toId || settleAmount <= 0) {
      return toast.error("Please provide valid sender, recipient, and amount");
    }
    if (fromId === toId) {
      return toast.error("Sender and Recipient cannot be the same person");
    }

    setSubmitting(true);
    const debtorName = members.find((m) => m._id === fromId)?.name || "Person Who Needs to Pay";
    const creditorName = members.find((m) => m._id === toId)?.name || "Person Who Will Receive Money";

    try {
      await settlementService.create({
        groupId: group._id,
        paidTo: toId,
        amount: Number(settleAmount),
        note: `${debtorName} settled with ${creditorName}`,
      });
      toast.success("Settlement recorded successfully!");
      onSettled?.();
      onClose?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to record settlement");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    handleSettle(debtorId, creditorId, Number(amount));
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
          <motion.div
            initial={{ y: 24, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 12, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            className="card w-full max-w-md p-6 relative"
          >
            <button type="button" onClick={onClose} className="absolute right-4 top-4 btn-ghost !p-2" aria-label="Close">
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="h-10 w-10 rounded-xl bg-gradient-brand text-white grid place-items-center">
                <Wallet className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold">Settle balances</h2>
                <p className="text-xs text-ink-500 dark:text-ink-400">
                  {group?.name ? `In ${group.name}` : "Choose a group"}
                </p>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 rounded-xl border border-ink-200 dark:border-white/10 p-1 mb-4">
              <button
                type="button"
                onClick={() => setActiveTab("suggested")}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition ${
                  activeTab === "suggested"
                    ? "bg-gradient-brand text-white shadow-glow"
                    : "text-ink-600 dark:text-ink-300 hover:bg-ink-50 dark:hover:bg-white/5"
                }`}
              >
                Suggested Payment Settlement
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("custom")}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition ${
                  activeTab === "custom"
                    ? "bg-gradient-brand text-white shadow-glow"
                    : "text-ink-600 dark:text-ink-300 hover:bg-ink-50 dark:hover:bg-white/5"
                }`}
              >
                Custom Payment
              </button>
            </div>

            {activeTab === "suggested" ? (
              <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                {suggestedDebts.length === 0 ? (
                  <div className="text-center py-8 text-ink-500 dark:text-ink-400">
                    <p className="font-semibold text-sm">All settled up! 🎉</p>
                    <p className="text-xs mt-1">No outstanding balances to settle in this group.</p>
                  </div>
                ) : (
                  suggestedDebts.map((debt, index) => (
                    <div key={index} className="flex items-center justify-between p-3 rounded-xl bg-ink-50 dark:bg-white/5 border border-ink-100 dark:border-white/5">
                      <div className="text-xs min-w-0 flex-1">
                        <span className="font-semibold text-ink-800 dark:text-ink-200">{debt.fromName}</span>
                        <span className="text-ink-500 dark:text-ink-400 mx-1">pays</span>
                        <span className="font-semibold text-ink-800 dark:text-ink-200">{debt.toName}</span>
                        <p className="mt-1 text-sm font-display font-bold text-rose-500">{formatINR(debt.amount)}</p>
                      </div>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleSettle(debt.fromId, debt.toId, debt.amount)}
                        className="btn-primary !px-3 !py-1.5 !text-xs"
                      >
                        {submitting ? <LoadingSpinner size={12} /> : "Record Pay"}
                      </button>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <form onSubmit={handleCustomSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-ink-500 dark:text-ink-400">Who is paying? (Person Who Needs to Pay)</label>
                  <select className="input mt-1" value={debtorId} onChange={(e) => setDebtorId(e.target.value)}>
                    {members.map((m) => (
                      <option key={m._id} value={m._id}>{m.name || m.email}</option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-center my-1">
                  <div className="h-8 w-8 rounded-full border border-ink-100 dark:border-white/5 bg-ink-50 dark:bg-ink-900 grid place-items-center text-ink-400">
                    <ArrowRight className="h-4 w-4 rotate-90" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-ink-500 dark:text-ink-400">Who is receiving? (Person Who Will Receive Money)</label>
                  <select className="input mt-1" value={creditorId} onChange={(e) => setCreditorId(e.target.value)}>
                    {members.map((m) => (
                      <option key={m._id} value={m._id}>{m.name || m.email}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-ink-500 dark:text-ink-400">Amount (₹)</label>
                  <input type="number" required className="input mt-1" placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value)} />
                </div>
                <div className="mt-6 flex items-center justify-end gap-2">
                  <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
                  <button type="submit" disabled={submitting} className="btn-primary">
                    {submitting ? <LoadingSpinner size={16} /> : <Check className="h-4 w-4" />} Record Settlement
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
