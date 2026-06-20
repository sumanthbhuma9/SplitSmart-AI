// services/expenseService.js
// Business logic for expense operations — extracted from controllers
// Handles pagination, soft delete, edit history, and dashboard aggregation

const mongoose = require("mongoose");
const Expense = require("../models/Expense");
const Group = require("../models/Group");
const { PAGINATION } = require("../config/constants");

/**
 * Get paginated expenses for a group with optional filters
 */
const getGroupExpensesPaginated = async (groupId, options = {}) => {
  const {
    page = PAGINATION.DEFAULT_PAGE,
    limit = PAGINATION.DEFAULT_LIMIT,
    category,
    startDate,
    endDate,
    sort = "newest",
  } = options;

  const query = { groupId: new mongoose.Types.ObjectId(groupId) };

  if (category) query.category = category;
  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) query.createdAt.$lte = new Date(endDate);
  }

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    amount_high: { amount: -1 },
    amount_low: { amount: 1 },
  };

  const skip = (page - 1) * limit;

  const [expenses, total] = await Promise.all([
    Expense.find(query)
      .populate("paidBy", "name email")
      .populate("splitBetween", "name email")
      .sort(sortMap[sort] || sortMap.newest)
      .skip(skip)
      .limit(limit)
      .lean(), // Read-only — plain JS objects for performance
    Expense.countDocuments(query),
  ]);

  return {
    expenses,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
      hasMore: page * limit < total,
    },
  };
};

/**
 * Soft-delete an expense (sets isDeleted: true instead of removing from DB)
 */
const softDeleteExpense = async (expenseId, userId) => {
  const expense = await Expense.findById(expenseId);
  if (!expense) return null;

  expense.isDeleted = true;
  expense.deletedAt = new Date();
  expense.deletedBy = userId;
  await expense.save();

  return expense;
};

/**
 * Update an expense with edit history tracking
 */
const updateExpense = async (expenseId, updates, userId) => {
  const expense = await Expense.findById(expenseId);
  if (!expense) return null;

  // Store previous values in edit history
  const previousValues = {};
  for (const key of Object.keys(updates)) {
    if (expense[key] !== undefined) {
      previousValues[key] = expense[key];
    }
  }

  expense.editHistory.push({
    editedBy: userId,
    editedAt: new Date(),
    previousValues,
  });

  // Apply updates
  Object.assign(expense, updates);

  // Recalculate splitAmount if amount or splitBetween changed
  if (updates.amount || updates.splitBetween) {
    if (expense.splitBetween && expense.splitBetween.length > 0) {
      expense.splitAmount = parseFloat(
        (expense.amount / expense.splitBetween.length).toFixed(2)
      );
    }
  }

  // Recalculate nextRecurrenceDate if recurring interval changed
  if (updates.isRecurring !== undefined || updates.recurringInterval !== undefined) {
    if (expense.isRecurring && expense.recurringInterval) {
      const nextDate = new Date();
      switch (expense.recurringInterval) {
        case "daily": nextDate.setDate(nextDate.getDate() + 1); break;
        case "weekly": nextDate.setDate(nextDate.getDate() + 7); break;
        case "biweekly": nextDate.setDate(nextDate.getDate() + 14); break;
        case "monthly": nextDate.setMonth(nextDate.getMonth() + 1); break;
        case "yearly": nextDate.setFullYear(nextDate.getFullYear() + 1); break;
      }
      expense.nextRecurrenceDate = nextDate;
    } else {
      expense.nextRecurrenceDate = null;
    }
  }

  await expense.save();
  return expense;
};

/**
 * Get dashboard statistics using MongoDB aggregation pipeline
 * Replaces the old in-memory computation approach
 */
const getDashboardStats = async (userId) => {
  const uId = new mongoose.Types.ObjectId(userId);

  // Find all groups the user belongs to
  const groups = await Group.find({ members: uId }).select("_id name");
  const groupIds = groups.map((g) => g._id);

  if (groupIds.length === 0) {
    return {
      recentTransactions: [],
      categoryStats: [],
      monthlyStats: [],
    };
  }

  // 1. Recent expenses — paginated, across all groups
  const recentExpenses = await Expense.find({ groupId: { $in: groupIds } })
    .populate("paidBy", "name email")
    .populate("splitBetween", "name email")
    .sort({ createdAt: -1 })
    .limit(10);

  const recentTransactions = recentExpenses.map((e) => {
    const group = groups.find((g) => g._id.toString() === e.groupId.toString());
    return {
      _id: e._id,
      description: e.description,
      amount: e.amount,
      group: group ? group.name : "Unknown Group",
      groupId: e.groupId,
      date: e.createdAt,
      status: e.description.toLowerCase().startsWith("settle:") ? "Settled" : "Pending",
      category: e.category || "Other",
      paidBy: e.paidBy?.name || e.paidBy?.email || "Someone",
    };
  });

  // 2. Category breakdown — aggregation pipeline (replaces in-memory loop)
  const categoryAgg = await Expense.aggregate([
    {
      $match: {
        groupId: { $in: groupIds },
        splitBetween: uId,
        isDeleted: { $ne: true },
      },
    },
    {
      $project: {
        category: { $ifNull: ["$category", "Other"] },
        share: { $divide: ["$amount", { $size: "$splitBetween" }] },
      },
    },
    {
      $group: {
        _id: "$category",
        value: { $sum: "$share" },
      },
    },
    { $sort: { value: -1 } },
  ]).option({ maxTimeMS: 10000 });

  const categoryStats = categoryAgg.map((c) => ({
    name: c._id,
    value: parseFloat(c.value.toFixed(2)),
  }));

  // 3. Monthly spending trend — aggregation pipeline
  const currentYear = new Date().getFullYear();
  const monthlyAgg = await Expense.aggregate([
    {
      $match: {
        groupId: { $in: groupIds },
        splitBetween: uId,
        isDeleted: { $ne: true },
        createdAt: {
          $gte: new Date(`${currentYear}-01-01`),
          $lte: new Date(`${currentYear}-12-31T23:59:59`),
        },
      },
    },
    {
      $project: {
        month: { $month: "$createdAt" },
        share: { $divide: ["$amount", { $size: "$splitBetween" }] },
      },
    },
    {
      $group: {
        _id: "$month",
        value: { $sum: "$share" },
      },
    },
    { $sort: { _id: 1 } },
  ]).option({ maxTimeMS: 10000 });

  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthlyMap = {};
  months.forEach((m, i) => {
    monthlyMap[i + 1] = 0;
  });
  monthlyAgg.forEach((m) => {
    monthlyMap[m._id] = parseFloat(m.value.toFixed(2));
  });

  const monthlyStats = months.map((m, i) => ({
    m,
    v: monthlyMap[i + 1],
  }));

  return { recentTransactions, categoryStats, monthlyStats };
};

module.exports = {
  getGroupExpensesPaginated,
  softDeleteExpense,
  updateExpense,
  getDashboardStats,
};
