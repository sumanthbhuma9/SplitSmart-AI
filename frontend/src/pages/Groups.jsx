import { useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Search, X, ArrowUpDown } from "lucide-react";
import toast from "react-hot-toast";
import GroupCard from "../components/GroupCard.jsx";
import LoadingSpinner from "../components/LoadingSpinner.jsx";
import ConfirmModal from "../components/ConfirmModal.jsx";
import { groupService } from "../services/groupService.js";

export default function Groups() {
  const { searchQuery, setSearchQuery } = useOutletContext() || {};
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("recent");
  const [filter, setFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState({ open: false, title: "", message: "", onConfirm: null });

  const currentSearch = searchQuery !== undefined ? searchQuery : search;
  const handleSearchChange = (val) => {
    if (setSearchQuery) {
      setSearchQuery(val);
    } else {
      setSearch(val);
    }
  };

  const load = () => {
    setLoading(true);
    groupService.list()
      .then((res) => {
        const list = res?.groups || res?.data || [];
        setGroups(list);
      })
      .catch(() => setGroups([]))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const handleDeleteGroup = async (group) => {
    setConfirmConfig({
      open: true,
      title: "Delete Group",
      message: `Are you sure you want to delete "${group.name}" group? All associated expenses will be deleted permanently.`,
      onConfirm: async () => {
        try {
          await groupService.delete(group._id);
          toast.success("Group deleted successfully");
          load();
        } catch (err) {
          toast.error(err?.response?.data?.message || "Failed to delete group");
        }
      }
    });
  };

  const visible = useMemo(() => {
    let g = [...groups];
    if (currentSearch) g = g.filter((x) => x.name?.toLowerCase().includes(currentSearch.toLowerCase()));
    if (filter === "toPay") g = g.filter((x) => (x.balance || 0) < 0);
    if (filter === "toReceive") g = g.filter((x) => (x.balance || 0) > 0);
    if (sort === "name") g.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "amount") g.sort((a, b) => (b.totalExpenses || 0) - (a.totalExpenses || 0));
    return g;
  }, [groups, currentSearch, filter, sort]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-semibold tracking-tight">Groups</h1>
          <p className="text-sm text-ink-500 dark:text-ink-400">Every shared ledger you're part of.</p>
        </div>
        <button onClick={() => setCreateOpen(true)} className="btn-primary"><Plus className="h-4 w-4" /> Create group</button>
      </div>

      <div className="card p-3 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
          <input value={currentSearch} onChange={(e) => handleSearchChange(e.target.value)} placeholder="Search groups…" className="input pl-9" />
        </div>
        <div className="flex gap-1 rounded-xl border border-ink-200 dark:border-white/10 p-1">
          {[
            { k: "all", l: "All" },
            { k: "all", l: "All" },
            { k: "toPay", l: "You Need to Pay" },
            { k: "toReceive", l: "You Will Receive" },
          ].map((t) => (
            <button
              key={t.k}
              onClick={() => setFilter(t.k)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${filter === t.k ? "bg-gradient-brand text-white shadow-glow" : "text-ink-600 dark:text-ink-300"}`}
            >
              {t.l}
            </button>
          ))}
        </div>
        <button
          onClick={() => setSort(sort === "name" ? "amount" : sort === "amount" ? "recent" : "name")}
          className="btn-secondary !py-2"
          title="Sort"
        >
          <ArrowUpDown className="h-4 w-4" /> Sort: {sort}
        </button>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="card p-5 space-y-3">
              <div className="skeleton h-5 w-32" />
              <div className="skeleton h-3 w-20" />
              <div className="skeleton h-16 w-full mt-4" />
              <div className="skeleton h-9 w-full" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visible.map((g) => <GroupCard key={g._id} group={g} onDelete={() => handleDeleteGroup(g)} />)}
          {visible.length === 0 ? (
            <div className="col-span-full card p-10 text-center">
              <p className="font-display text-lg font-semibold">No groups yet</p>
              <p className="text-sm text-ink-500 dark:text-ink-400 mt-1">Create your first group to start splitting.</p>
              <button onClick={() => setCreateOpen(true)} className="btn-primary mt-4"><Plus className="h-4 w-4" /> Create group</button>
            </div>
          ) : null}
        </div>
      )}

      <CreateGroupModal open={createOpen} onClose={() => setCreateOpen(false)} onCreated={load} />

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

function CreateGroupModal({ open, onClose, onCreated }) {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return toast.error("Group name required");
    setLoading(true);
    try {
      await groupService.create({ name: name.trim() });
      toast.success("Group created");
      setName("");
      onCreated?.();
      onClose?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to create");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div className="fixed inset-0 z-50 grid place-items-center p-4 bg-ink-950/60 backdrop-blur-sm"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.form
            onSubmit={submit}
            onClick={(e) => e.stopPropagation()}
            initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 12, opacity: 0 }}
            className="card w-full max-w-md p-6 relative"
          >
            <button type="button" onClick={onClose} className="absolute right-4 top-4 btn-ghost !p-2"><X className="h-4 w-4" /></button>
            <h2 className="font-display text-lg font-semibold">New group</h2>
            <p className="text-xs text-ink-500 dark:text-ink-400 mt-1">Name your group — add members after.</p>
            <input className="input mt-5" placeholder="e.g. Goa Trip" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
              <button disabled={loading} className="btn-primary">{loading ? <LoadingSpinner size={16} /> : null} Create</button>
            </div>
          </motion.form>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
