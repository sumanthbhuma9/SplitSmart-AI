// services/analyticsService.js
// Business logic for spending analytics and reports

const mongoose = require("mongoose");
const Expense = require("../models/Expense");
const Group = require("../models/Group");
const Settlement = require("../models/Settlement");

/**
 * Get monthly spending report for a user in a given month/year
 */
const getMonthlyReport = async (userId, year, month) => {
  const uId = new mongoose.Types.ObjectId(userId);
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0, 23, 59, 59);

  const groups = await Group.find({ members: uId }).select("_id name");
  const groupIds = groups.map((g) => g._id);

  if (groupIds.length === 0) {
    return { totalSpent: 0, expenseCount: 0, categoryBreakdown: [], topExpenses: [], dailySpending: [] };
  }

  // Category breakdown
  const categoryBreakdown = await Expense.aggregate([
    {
      $match: {
        groupId: { $in: groupIds },
        splitBetween: uId,
        isDeleted: { $ne: true },
        createdAt: { $gte: startDate, $lte: endDate },
      },
    },
    {
      $project: {
        category: { $ifNull: ["$category", "Other"] },
        share: { $divide: ["$amount", { $size: "$splitBetween" }] },
      },
    },
    { $group: { _id: "$category", total: { $sum: "$share" }, count: { $sum: 1 } } },
    { $sort: { total: -1 } },
  ]);

  // Daily spending trend
  const dailySpending = await Expense.aggregate([
    {
      $match: {
        groupId: { $in: groupIds },
        splitBetween: uId,
        isDeleted: { $ne: true },
        createdAt: { $gte: startDate, $lte: endDate },
      },
    },
    {
      $project: {
        day: { $dayOfMonth: "$createdAt" },
        share: { $divide: ["$amount", { $size: "$splitBetween" }] },
      },
    },
    { $group: { _id: "$day", total: { $sum: "$share" } } },
    { $sort: { _id: 1 } },
  ]);

  // Top 5 expenses by amount
  const topExpenses = await Expense.find({
    groupId: { $in: groupIds },
    splitBetween: uId,
    isDeleted: { $ne: true },
    createdAt: { $gte: startDate, $lte: endDate },
  })
    .populate("paidBy", "name")
    .sort({ amount: -1 })
    .limit(5);

  const totalSpent = categoryBreakdown.reduce((sum, c) => sum + c.total, 0);
  const expenseCount = categoryBreakdown.reduce((sum, c) => sum + c.count, 0);

  return {
    totalSpent: parseFloat(totalSpent.toFixed(2)),
    expenseCount,
    categoryBreakdown: categoryBreakdown.map((c) => ({
      name: c._id,
      total: parseFloat(c.total.toFixed(2)),
      count: c.count,
    })),
    topExpenses: topExpenses.map((e) => ({
      description: e.description,
      amount: e.amount,
      category: e.category,
      paidBy: e.paidBy?.name || "Unknown",
      date: e.createdAt,
    })),
    dailySpending: dailySpending.map((d) => ({
      day: d._id,
      total: parseFloat(d.total.toFixed(2)),
    })),
  };
};

/**
 * Get category spending trends over the last N months
 */
const getCategoryTrends = async (userId, months = 6) => {
  const uId = new mongoose.Types.ObjectId(userId);
  const groups = await Group.find({ members: uId }).select("_id");
  const groupIds = groups.map((g) => g._id);

  if (groupIds.length === 0) return [];

  const startDate = new Date();
  startDate.setMonth(startDate.getMonth() - months);

  return Expense.aggregate([
    {
      $match: {
        groupId: { $in: groupIds },
        splitBetween: uId,
        isDeleted: { $ne: true },
        createdAt: { $gte: startDate },
      },
    },
    {
      $project: {
        yearMonth: {
          $dateToString: { format: "%Y-%m", date: "$createdAt" },
        },
        category: { $ifNull: ["$category", "Other"] },
        share: { $divide: ["$amount", { $size: "$splitBetween" }] },
      },
    },
    {
      $group: {
        _id: { yearMonth: "$yearMonth", category: "$category" },
        total: { $sum: "$share" },
      },
    },
    { $sort: { "_id.yearMonth": 1 } },
  ]);
};

/**
 * Get user spending trends (monthly totals over time)
 */
const getSpendingTrends = async (userId, months = 12) => {
  const uId = new mongoose.Types.ObjectId(userId);
  const groups = await Group.find({ members: uId }).select("_id");
  const groupIds = groups.map((g) => g._id);

  if (groupIds.length === 0) return [];

  const startDate = new Date();
  startDate.setMonth(startDate.getMonth() - months);

  return Expense.aggregate([
    {
      $match: {
        groupId: { $in: groupIds },
        splitBetween: uId,
        isDeleted: { $ne: true },
        createdAt: { $gte: startDate },
      },
    },
    {
      $project: {
        yearMonth: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
        share: { $divide: ["$amount", { $size: "$splitBetween" }] },
      },
    },
    {
      $group: {
        _id: "$yearMonth",
        total: { $sum: "$share" },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);
};

module.exports = { getMonthlyReport, getCategoryTrends, getSpendingTrends };
