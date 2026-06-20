// services/balanceService.js
// Core business logic: calculates who owes what within a group
// Uses MongoDB aggregation pipelines for performance

const mongoose = require("mongoose");
const Expense = require("../models/Expense");
const Settlement = require("../models/Settlement");

/**
 * calculateBalances(groupId)
 *
 * Uses MongoDB aggregation pipelines for both expense debts
 * and settlement adjustments.
 *
 * Returns a map of userId → { owes, owed, net }
 *
 * @param {string} groupId - MongoDB ObjectId of the group
 * @returns {object} Balance map keyed by userId string
 */
const calculateBalances = async (groupId) => {
  const gId = new mongoose.Types.ObjectId(groupId);

  // STEP 1: Aggregate expense debts using MongoDB pipeline
  // IMPORTANT: Calculate memberCount BEFORE $unwind destroys the array
  const debtPipeline = await Expense.aggregate([
    { $match: { groupId: gId, isDeleted: { $ne: true } } },
    // Store array size before unwinding
    {
      $addFields: {
        memberCount: { $size: { $ifNull: ["$splitBetween", []] } },
      },
    },
    // Filter out expenses with no split members
    { $match: { memberCount: { $gt: 0 } } },
    // Unwind splitBetween to create one doc per split member
    { $unwind: "$splitBetween" },
    {
      $project: {
        paidBy: 1,
        splitMember: "$splitBetween",
        perPerson: { $divide: ["$amount", "$memberCount"] },
      },
    },
    // Only keep rows where the split member is NOT the payer (actual debts)
    {
      $match: {
        $expr: { $ne: ["$splitMember", "$paidBy"] },
      },
    },
    // Group by debtor-creditor pair
    {
      $group: {
        _id: { debtor: "$splitMember", creditor: "$paidBy" },
        totalDebt: { $sum: "$perPerson" },
      },
    },
  ]).option({ maxTimeMS: 10000 });

  // Build balances map from aggregation results
  const balances = {};

  const initUser = (userId) => {
    const key = userId.toString();
    if (!balances[key]) {
      balances[key] = { owes: 0, owed: 0 };
    }
    return key;
  };

  // Process expense debts from aggregation
  for (const debt of debtPipeline) {
    const debtorId = initUser(debt._id.debtor);
    const creditorId = initUser(debt._id.creditor);
    balances[debtorId].owes += debt.totalDebt;
    balances[creditorId].owed += debt.totalDebt;
  }

  // STEP 2: Account for confirmed settlements via aggregation
  const settlementPipeline = await Settlement.aggregate([
    { $match: { groupId: gId, status: "confirmed" } },
    {
      $group: {
        _id: { payer: "$paidBy", recipient: "$paidTo" },
        totalSettled: { $sum: "$amount" },
      },
    },
  ]).option({ maxTimeMS: 10000 });

  for (const settlement of settlementPipeline) {
    const payerId = initUser(settlement._id.payer);
    const recipientId = initUser(settlement._id.recipient);
    balances[payerId].owes -= settlement.totalSettled;
    balances[recipientId].owed -= settlement.totalSettled;
  }

  // STEP 3: Round all values and compute net
  const result = {};
  for (const [userId, data] of Object.entries(balances)) {
    result[userId] = {
      owes: parseFloat(Math.max(0, data.owes).toFixed(2)),
      owed: parseFloat(Math.max(0, data.owed).toFixed(2)),
      net: parseFloat((data.owed - data.owes).toFixed(2)),
    };
  }

  return result;
};

/**
 * calculateGroupBalance(groupId, userId)
 *
 * Optimized: calculates balance for a single user in a group.
 * Used by getMyGroups to avoid computing ALL member balances.
 *
 * @param {string} groupId
 * @param {string} userId
 * @returns {number} Net balance for the user (positive = owed, negative = owes)
 */
const calculateGroupBalance = async (groupId, userId) => {
  const gId = new mongoose.Types.ObjectId(groupId);
  const uId = new mongoose.Types.ObjectId(userId);

  // Single aggregation to compute user's net balance in this group
  const [expenseResult] = await Expense.aggregate([
    { $match: { groupId: gId, isDeleted: { $ne: true } } },
    // Store array size before facets that may need it
    {
      $addFields: {
        memberCount: { $size: { $ifNull: ["$splitBetween", []] } },
      },
    },
    { $match: { memberCount: { $gt: 0 } } },
    {
      $facet: {
        // Sum of expenses the user paid (they are owed by split members)
        paid: [
          { $match: { paidBy: uId } },
          {
            $project: {
              // Amount owed to payer = total - payer's own share (if in splitBetween)
              owed: {
                $cond: {
                  if: { $in: [uId, "$splitBetween"] },
                  then: {
                    $subtract: [
                      "$amount",
                      { $divide: ["$amount", "$memberCount"] },
                    ],
                  },
                  else: "$amount",
                },
              },
            },
          },
          { $group: { _id: null, total: { $sum: "$owed" } } },
        ],
        // Sum of user's share in expenses paid by others
        owes: [
          { $match: { paidBy: { $ne: uId }, splitBetween: uId } },
          {
            $project: {
              share: { $divide: ["$amount", "$memberCount"] },
            },
          },
          { $group: { _id: null, total: { $sum: "$share" } } },
        ],
      },
    },
  ]).option({ maxTimeMS: 10000 });

  const owed = expenseResult?.paid?.[0]?.total || 0;
  const owes = expenseResult?.owes?.[0]?.total || 0;

  // Account for confirmed settlements
  const [settlementResult] = await Settlement.aggregate([
    { $match: { groupId: gId, status: "confirmed" } },
    {
      $facet: {
        settledOut: [
          { $match: { paidBy: uId } },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ],
        settledIn: [
          { $match: { paidTo: uId } },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ],
      },
    },
  ]).option({ maxTimeMS: 10000 });

  const settledOut = settlementResult?.settledOut?.[0]?.total || 0;
  const settledIn = settlementResult?.settledIn?.[0]?.total || 0;

  const net = (owed - owes) - (settledOut - settledIn);
  return parseFloat(net.toFixed(2));
};

module.exports = { calculateBalances, calculateGroupBalance };
