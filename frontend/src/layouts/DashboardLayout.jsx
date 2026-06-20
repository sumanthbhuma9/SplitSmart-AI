import { useState } from "react";
import { Outlet } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar.jsx";
import Sidebar from "../components/Sidebar.jsx";
import ExpenseModal from "../components/ExpenseModal.jsx";
import AIChatbot from "../components/AIChatbot.jsx";

export default function DashboardLayout() {
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <div className="min-h-screen flex bg-ink-50 dark:bg-ink-950">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar searchQuery={searchQuery} setSearchQuery={setSearchQuery} onAddExpense={() => setExpenseOpen(true)} />
        <motion.main
          key="main"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="flex-1 p-4 lg:p-6 max-w-[1400px] mx-auto w-full"
        >
          <Outlet context={{ openAddExpense: () => setExpenseOpen(true), searchQuery, setSearchQuery }} />
        </motion.main>
      </div>
      <ExpenseModal open={expenseOpen} onClose={() => setExpenseOpen(false)} group={null} />
      <AIChatbot />
    </div>
  );
}
