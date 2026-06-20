// services/settlementService.js
// Business logic for debt settlements — graph-based optimization

const mongoose = require("mongoose");
const Settlement = require("../models/Settlement");
const { calculateBalances } = require("./balanceService");
const { PAGINATION } = require("../config/constants");

/**
 * Create a new settlement record
 */
const createSettlement = async ({ groupId, paidBy, paidTo, amount, note }) => {
  const settlement = await Settlement.create({
    groupId,
    paidBy,
    paidTo,
    amount,
    note: note || "",
    status: "confirmed", // Auto-confirm for now
    confirmedAt: new Date(),
  });

  return settlement.populate([
    { path: "paidBy", select: "name email" },
    { path: "paidTo", select: "name email" },
  ]);
};

/**
 * Confirm a pending settlement
 */
const confirmSettlement = async (settlementId, userId) => {
  const settlement = await Settlement.findById(settlementId);
  if (!settlement) return null;

  // Only the recipient can confirm
  if (settlement.paidTo.toString() !== userId.toString()) {
    throw new Error("Only the recipient can confirm a settlement");
  }

  settlement.status = "confirmed";
  settlement.confirmedAt = new Date();
  await settlement.save();

  return settlement.populate([
    { path: "paidBy", select: "name email" },
    { path: "paidTo", select: "name email" },
  ]);
};

/**
 * Get paginated settlement history for a group
 */
const getSettlementHistory = async (groupId, options = {}) => {
  const { page = PAGINATION.DEFAULT_PAGE, limit = PAGINATION.DEFAULT_LIMIT } = options;
  const skip = (page - 1) * limit;

  const query = { groupId: new mongoose.Types.ObjectId(groupId) };

  const [settlements, total] = await Promise.all([
    Settlement.find(query)
      .populate("paidBy", "name email")
      .populate("paidTo", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Settlement.countDocuments(query),
  ]);

  return {
    settlements,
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
 * getOptimizedSettlements(groupId)
 *
 * Debt simplification using a greedy algorithm on the balance graph.
 * Minimizes the number of transactions needed to settle all debts.
 *
 * Algorithm:
 * 1. Calculate net balances for all members
 * 2. Separate into debtors (net < 0) and creditors (net > 0)
 * 3. Greedily match largest debtor with largest creditor
 *
 * @param {string} groupId
 * @returns {Array} Optimized list of { from, to, amount } transactions
 */
const getOptimizedSettlements = async (groupId) => {
  const balances = await calculateBalances(groupId);

  const debtors = []; // People who owe money (net < 0)
  const creditors = []; // People who are owed money (net > 0)

  for (const [userId, data] of Object.entries(balances)) {
    if (data.net < -0.01) {
      debtors.push({ userId, name: data.name, amount: Math.abs(data.net) });
    } else if (data.net > 0.01) {
      creditors.push({ userId, name: data.name, amount: data.net });
    }
  }

  // Sort: largest debts/credits first for optimal matching
  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const transactions = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];

    if (debtor.amount < 0.01) { i++; continue; }
    if (creditor.amount < 0.01) { j++; continue; }

    const settleAmount = parseFloat(Math.min(debtor.amount, creditor.amount).toFixed(2));

    transactions.push({
      fromId: debtor.userId,
      fromName: debtor.name || "Unknown",
      toId: creditor.userId,
      toName: creditor.name || "Unknown",
      amount: settleAmount,
    });

    debtor.amount -= settleAmount;
    creditor.amount -= settleAmount;

    if (debtor.amount < 0.01) i++;
    if (creditor.amount < 0.01) j++;
  }

  return transactions;
};

/**
 * Generate settlement report for a group
 */
const generateSettlementReport = async (groupId) => {
  const gId = new mongoose.Types.ObjectId(groupId);

  const [totalSettled, recentSettlements, statusCounts] = await Promise.all([
    Settlement.aggregate([
      { $match: { groupId: gId, status: "confirmed" } },
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
    Settlement.find({ groupId: gId })
      .populate("paidBy", "name email")
      .populate("paidTo", "name email")
      .sort({ createdAt: -1 })
      .limit(10),
    Settlement.aggregate([
      { $match: { groupId: gId } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
  ]);

  return {
    totalSettledAmount: totalSettled[0]?.total || 0,
    totalSettlements: totalSettled[0]?.count || 0,
    recentSettlements,
    statusBreakdown: statusCounts.reduce((acc, s) => {
      acc[s._id] = s.count;
      return acc;
    }, {}),
  };
};

module.exports = {
  createSettlement,
  confirmSettlement,
  getSettlementHistory,
  getOptimizedSettlements,
  generateSettlementReport,
};
