import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Sparkles, Camera } from "lucide-react";
import toast from "react-hot-toast";
import CategoryBadge from "./CategoryBadge.jsx";
import LoadingSpinner from "./LoadingSpinner.jsx";
import ReceiptScanner from "./ReceiptScanner.jsx";
import { suggestCategory } from "../utils/category.js";
import { expenseService } from "../services/expenseService.js";
import { groupService } from "../services/groupService.js";

const CATEGORIES = ["Food", "Travel", "Entertainment", "Shopping", "Bills", "Other"];

export default function ExpenseModal({ open, onClose, group, onCreated, expenseToEdit }) {
  const [groups, setGroups] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Other");
  const [paidBy, setPaidBy] = useState("");
  const [splitBetween, setSplitBetween] = useState([]);
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringInterval, setRecurringInterval] = useState("monthly");
  const [submitting, setSubmitting] = useState(false);
  const [showScanner, setShowScanner] = useState(false);

  const activeGroup = useMemo(() => {
    if (group) return group;
    return groups.find((g) => g._id === selectedGroupId) || null;
  }, [group, groups, selectedGroupId]);

  const members = activeGroup?.members || [];
  const suggestion = useMemo(() => suggestCategory(description), [description]);

  // Synchronize category with suggestion, unless manually modified or in editing mode
  useEffect(() => {
    if (!expenseToEdit && suggestion?.category) {
      setCategory(suggestion.category);
    }
  }, [suggestion, expenseToEdit]);

  useEffect(() => {
    if (open) {
      setSubmitting(false);
      setShowScanner(false);

      if (expenseToEdit) {
        setDescription(expenseToEdit.description || "");
        setAmount(expenseToEdit.amount?.toString() || "");
        setCategory(expenseToEdit.category || "Other");
        setPaidBy(expenseToEdit.paidBy?._id || expenseToEdit.paidBy || "");
        setSplitBetween(expenseToEdit.splitBetween?.map((m) => m._id || m) || []);
        setIsRecurring(expenseToEdit.isRecurring || false);
        setRecurringInterval(expenseToEdit.recurringInterval || "monthly");
      } else {
        setDescription("");
        setAmount("");
        setCategory("Other");
        setIsRecurring(false);
        setRecurringInterval("monthly");

        if (group) {
          setPaidBy(group.members?.[0]?._id || "");
          setSplitBetween(group.members?.map((m) => m._id) || []);
        } else {
          groupService.list()
            .then((res) => {
              const list = res?.groups || res?.data || [];
              setGroups(list);
              if (list.length > 0) {
                setSelectedGroupId(list[0]._id);
                setPaidBy(list[0].members?.[0]?._id || "");
                setSplitBetween(list[0].members?.map((m) => m._id) || []);
              }
            })
            .catch(() => setGroups([]));
        }
      }
    }
  }, [open, group, expenseToEdit]);

  const handleGroupChange = (groupId) => {
    setSelectedGroupId(groupId);
    const g = groups.find((x) => x._id === groupId);
    if (g) {
      setPaidBy(g.members?.[0]?._id || "");
      setSplitBetween(g.members?.map((m) => m._id) || []);
    }
  };

  const toggleSplit = (id) =>
    setSplitBetween((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const handleScanResult = (result) => {
    if (result.description) setDescription(result.description);
    if (result.amount) setAmount(result.amount.toString());
    if (result.category && CATEGORIES.includes(result.category)) {
      setCategory(result.category);
    }
    setShowScanner(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!activeGroup?._id) return toast.error("Select a group first");
    if (!description.trim()) return toast.error("Add a description");
    if (!amount || Number(amount) <= 0) return toast.error("Enter a valid amount");
    if (!paidBy) return toast.error("Select who paid");
    if (splitBetween.length === 0) return toast.error("Select at least one person");

    setSubmitting(true);
    try {
      const payload = {
        groupId: activeGroup._id,
        description: description.trim(),
        amount: Number(amount),
        paidBy,
        splitBetween,
        category,
        isRecurring,
        recurringInterval: isRecurring ? recurringInterval : null,
      };

      if (expenseToEdit) {
        await expenseService.update(expenseToEdit._id, payload);
        toast.success("Expense updated successfully");
      } else {
        await expenseService.create(payload);
        toast.success("Expense added successfully");
      }

      onCreated?.();
      onClose?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || `Failed to ${expenseToEdit ? "update" : "add"} expense`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-center p-4 bg-ink-950/60 backdrop-blur-sm overflow-y-auto"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.form
            onSubmit={submit}
            initial={{ y: 24, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 12, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            className="card w-full max-w-lg p-6 relative my-8"
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute right-4 top-4 btn-ghost !p-2"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center justify-between mb-5 pr-8">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-brand text-white grid place-items-center">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-semibold">Add expense</h2>
                  <p className="text-xs text-ink-500 dark:text-ink-400">
                    {activeGroup?.name ? `In ${activeGroup.name}` : "Choose a group"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowScanner(!showScanner)}
                className={`btn-ghost !py-1.5 !px-3 !text-xs flex items-center gap-1 border border-brand-200 dark:border-brand-900/30 ${
                  showScanner ? "bg-brand-500 !text-white" : "text-brand-500 hover:bg-brand-50/50"
                }`}
              >
                <Camera className="h-3.5 w-3.5" />
                Scan Receipt
              </button>
            </div>

            {/* AI Scanner Container */}
            <AnimatePresence>
              {showScanner && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden mb-4 p-4 rounded-2xl bg-ink-50/50 dark:bg-white/5 border border-ink-100 dark:border-white/10"
                >
                  <ReceiptScanner
                    onResult={handleScanResult}
                    onClose={() => setShowScanner(false)}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-4">
              {!group ? (
                <div>
                  <label className="text-xs font-medium text-ink-500 dark:text-ink-400">Choose Group</label>
                  {groups.length === 0 ? (
                    <div className="text-xs text-rose-500 mt-1">
                      You must create or join a group first to add an expense.
                    </div>
                  ) : (
                    <select
                      className="input mt-1"
                      value={selectedGroupId}
                      onChange={(e) => handleGroupChange(e.target.value)}
                    >
                      {groups.map((g) => (
                        <option key={g._id} value={g._id}>{g.name}</option>
                      ))}
                    </select>
                  )}
                </div>
              ) : null}

              <div>
                <label className="text-xs font-medium text-ink-500 dark:text-ink-400">Description</label>
                <input
                  className="input mt-1"
                  placeholder="e.g. Swiggy order"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
                {description && (
                  <div className="mt-2 flex items-center gap-2 text-xs text-ink-500 dark:text-ink-400">
                    <Sparkles className="h-3.5 w-3.5 text-brand-500" /> Auto-detected:
                    <CategoryBadge category={suggestion.category} />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-ink-500 dark:text-ink-400">Category</label>
                  <select
                    className="input mt-1"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-ink-500 dark:text-ink-400">Amount (₹)</label>
                  <input
                    type="number"
                    inputMode="decimal"
                    className="input mt-1"
                    placeholder="0"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-ink-500 dark:text-ink-400">Paid by</label>
                <select
                  className="input mt-1"
                  value={paidBy}
                  onChange={(e) => setPaidBy(e.target.value)}
                >
                  {members.map((m) => (
                    <option key={m._id} value={m._id}>{m.name || m.email}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-ink-500 dark:text-ink-400">Split between</label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {members.map((m) => {
                    const active = splitBetween.includes(m._id);
                    return (
                      <button
                        type="button"
                        key={m._id}
                        onClick={() => toggleSplit(m._id)}
                        className={`chip border transition ${
                          active
                            ? "bg-brand-500 text-white border-brand-500"
                            : "border-ink-200 dark:border-white/10 text-ink-600 dark:text-ink-300 hover:bg-ink-50 dark:hover:bg-white/5"
                        }`}
                      >
                        {m.name || m.email}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 text-xs font-medium text-ink-500 dark:text-ink-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isRecurring}
                    onChange={(e) => setIsRecurring(e.target.checked)}
                    className="rounded border-ink-300 text-brand-500 focus:ring-brand-500 bg-transparent"
                  />
                  This is a recurring expense
                </label>
                {isRecurring && (
                  <select
                    className="input mt-2"
                    value={recurringInterval}
                    onChange={(e) => setRecurringInterval(e.target.value)}
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="biweekly">Bi-weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                )}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2">
              <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? <LoadingSpinner size={16} /> : null}
                Add expense
              </button>
            </div>
          </motion.form>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
