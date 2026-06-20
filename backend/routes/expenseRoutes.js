// routes/expenseRoutes.js
// Expense management routes with validation and pagination

const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { createExpenseSchema, updateExpenseSchema, expenseQuerySchema } = require("../validators/expenseValidator");
const {
  createExpense,
  getGroupExpenses,
  getGroupBalances,
  getDashboardData,
  updateExpense,
  deleteExpense,
  exportGroupExpenses,
} = require("../controllers/expenseController");

router.use(protect); // All expense routes are protected

router.post("/", validate(createExpenseSchema), createExpense);
router.get("/dashboard", getDashboardData);
router.get("/group/:groupId", validate(expenseQuerySchema, "query"), getGroupExpenses);
router.get("/group/:groupId/export", exportGroupExpenses);
router.get("/group/:groupId/balances", getGroupBalances);
router.put("/:expenseId", validate(updateExpenseSchema), updateExpense);
router.delete("/:expenseId", deleteExpense);

module.exports = router;
