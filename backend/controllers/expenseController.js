// controllers/expenseController.js
// Handles all HTTP logic for expense-related routes
// Business logic delegated to services

const Expense = require("../models/Expense");
const Group = require("../models/Group");
const ErrorResponse = require("../utils/errorResponse");
const calculateSplit = require("../utils/calculateSplit");
const { calculateBalances } = require("../services/balanceService");
const expenseService = require("../services/expenseService");
const notificationService = require("../services/notificationService");

// -----------------------------------------------
// @desc    Create a new expense in a group
// @route   POST /api/expenses
// @access  Private
// -----------------------------------------------
const createExpense = async (req, res, next) => {
  const { groupId, amount, description, splitBetween, paidBy, category, isRecurring, recurringInterval } = req.body;

  // Verify group exists
  const group = await Group.findById(groupId);
  if (!group) {
    return next(new ErrorResponse("Group not found", 404));
  }

  // Verify requesting user is a member
  const isRequesterMember = group.members.some(
    (m) => m.toString() === req.user._id.toString()
  );
  if (!isRequesterMember) {
    return next(new ErrorResponse("You are not a member of this group", 403));
  }

  // Verify payer is a member
  const payerId = paidBy || req.user._id;
  const isPayerMember = group.members.some(
    (m) => m.toString() === payerId.toString()
  );
  if (!isPayerMember) {
    return next(new ErrorResponse("The payer must be a member of this group", 400));
  }

  // Determine split members
  let membersToSplit = splitBetween && splitBetween.length > 0
    ? splitBetween
    : group.members.map((m) => m.toString());

  // Validate all split members are group members
  const groupMemberIds = group.members.map((m) => m.toString());
  const invalidMembers = membersToSplit.filter(
    (id) => !groupMemberIds.includes(id.toString())
  );
  if (invalidMembers.length > 0) {
    return next(
      new ErrorResponse(
        `Some users in splitBetween are not group members: ${invalidMembers.join(", ")}`,
        400
      )
    );
  }

  const splitResult = calculateSplit(amount, membersToSplit.length);

  let nextRecurrenceDate = null;
  if (isRecurring && recurringInterval) {
    const nextDate = new Date();
    switch (recurringInterval) {
      case "daily": nextDate.setDate(nextDate.getDate() + 1); break;
      case "weekly": nextDate.setDate(nextDate.getDate() + 7); break;
      case "biweekly": nextDate.setDate(nextDate.getDate() + 14); break;
      case "monthly": nextDate.setMonth(nextDate.getMonth() + 1); break;
      case "yearly": nextDate.setFullYear(nextDate.getFullYear() + 1); break;
    }
    nextRecurrenceDate = nextDate;
  }

  // Create expense
  const expense = await Expense.create({
    groupId,
    paidBy: payerId,
    amount,
    description,
    splitBetween: membersToSplit,
    splitAmount: splitResult.perPerson,
    category: category || "Other",
    isRecurring: isRecurring || false,
    recurringInterval: isRecurring ? recurringInterval : null,
    nextRecurrenceDate,
  });

  await expense.populate("paidBy", "name email");
  await expense.populate("splitBetween", "name email");

  // Send notifications to group members (fire-and-forget)
  notificationService.notifyExpenseAdded(
    group.members.map((m) => m.toString()),
    {
      expensePayer: payerId,
      description,
      amount,
      groupId: group._id,
      groupName: group.name,
    }
  ).catch((err) => console.error("Notification error:", err.message));

  res.status(201).json({
    success: true,
    message: "Expense added successfully",
    expense,
    splitSummary: {
      totalAmount: splitResult.totalAmount,
      splitAmong: splitResult.memberCount,
      perPerson: splitResult.perPerson,
    },
  });
};

// -----------------------------------------------
// @desc    Get paginated expenses for a group
// @route   GET /api/expenses/group/:groupId
// @access  Private
// -----------------------------------------------
const getGroupExpenses = async (req, res, next) => {
  const { groupId } = req.params;

  // Check group exists and user is a member
  const group = await Group.findById(groupId);
  if (!group) {
    return next(new ErrorResponse("Group not found", 404));
  }

  const isMember = group.members.some(
    (m) => m.toString() === req.user._id.toString()
  );
  if (!isMember) {
    return next(new ErrorResponse("Access denied", 403));
  }

  // Use service for paginated, filtered results
  const result = await expenseService.getGroupExpensesPaginated(groupId, {
    page: parseInt(req.query.page) || 1,
    limit: parseInt(req.query.limit) || 20,
    category: req.query.category,
    startDate: req.query.startDate,
    endDate: req.query.endDate,
    sort: req.query.sort,
  });

  res.status(200).json({
    success: true,
    ...result,
  });
};

// -----------------------------------------------
// @desc    Get balance summary for a group
// @route   GET /api/expenses/group/:groupId/balances
// @access  Private
// -----------------------------------------------
const getGroupBalances = async (req, res, next) => {
  const { groupId } = req.params;

  const group = await Group.findById(groupId).populate("members", "name email");
  if (!group) {
    return next(new ErrorResponse("Group not found", 404));
  }

  const isMember = group.members.some(
    (m) => m._id.toString() === req.user._id.toString()
  );
  if (!isMember) {
    return next(new ErrorResponse("Access denied", 403));
  }

  const balances = await calculateBalances(groupId);

  // Enrich the balance map with user names
  const enrichedBalances = {};
  for (const member of group.members) {
    const userId = member._id.toString();
    enrichedBalances[userId] = {
      name: member.name,
      email: member.email,
      ...(balances[userId] || { owes: 0, owed: 0, net: 0 }),
    };
  }

  res.status(200).json({
    success: true,
    groupName: group.name,
    balances: enrichedBalances,
  });
};

// -----------------------------------------------
// @desc    Get dashboard analytics
// @route   GET /api/expenses/dashboard
// @access  Private
// -----------------------------------------------
const getDashboardData = async (req, res, next) => {
  // Delegated to service — replaces the old 250-line monolith
  const data = await expenseService.getDashboardStats(req.user._id);

  res.status(200).json({
    success: true,
    ...data,
  });
};

// -----------------------------------------------
// @desc    Update an expense
// @route   PUT /api/expenses/:expenseId
// @access  Private (group members only)
// -----------------------------------------------
const updateExpense = async (req, res, next) => {
  const { expenseId } = req.params;

  const expense = await Expense.findById(expenseId);
  if (!expense) {
    return next(new ErrorResponse("Expense not found", 404));
  }

  // Verify group exists and user is a member
  const group = await Group.findById(expense.groupId);
  if (!group) {
    return next(new ErrorResponse("Group not found", 404));
  }

  const isMember = group.members.some(
    (m) => m.toString() === req.user._id.toString()
  );
  if (!isMember) {
    return next(new ErrorResponse("Access denied", 403));
  }

  const updated = await expenseService.updateExpense(expenseId, req.body, req.user._id);

  await updated.populate("paidBy", "name email");
  await updated.populate("splitBetween", "name email");

  res.status(200).json({
    success: true,
    message: "Expense updated successfully",
    expense: updated,
  });
};

// -----------------------------------------------
// @desc    Soft-delete an expense
// @route   DELETE /api/expenses/:expenseId
// @access  Private (group members only)
// -----------------------------------------------
const deleteExpense = async (req, res, next) => {
  const { expenseId } = req.params;

  const expense = await Expense.findById(expenseId);
  if (!expense) {
    return next(new ErrorResponse("Expense not found", 404));
  }

  // Verify group exists
  const group = await Group.findById(expense.groupId);
  if (!group) {
    return next(new ErrorResponse("Group associated with this expense not found", 404));
  }

  // Check requesting user is a member
  const isMember = group.members.some(
    (m) => m.toString() === req.user._id.toString()
  );
  if (!isMember) {
    return next(new ErrorResponse("Access denied. You are not a member of this group", 403));
  }

  // Soft delete instead of permanent removal
  await expenseService.softDeleteExpense(expenseId, req.user._id);

  res.status(200).json({
    success: true,
    message: "Expense deleted successfully",
  });
};

// -----------------------------------------------
// @desc    Export group expenses as CSV
// @route   GET /api/expenses/group/:groupId/export
// @access  Private
// -----------------------------------------------
const exportGroupExpenses = async (req, res, next) => {
  const { groupId } = req.params;

  const group = await Group.findById(groupId);
  if (!group) return next(new ErrorResponse("Group not found", 404));

  const isMember = group.members.some(
    (m) => m.toString() === req.user._id.toString()
  );
  if (!isMember) return next(new ErrorResponse("Access denied", 403));

  const expenses = await Expense.find({ groupId, isDeleted: { $ne: true } })
    .populate("paidBy", "name email")
    .sort({ createdAt: -1 });

  // Generate CSV
  let csv = "Date,Description,Category,Amount,Paid By\n";
  expenses.forEach((e) => {
    const date = e.createdAt.toISOString().split("T")[0];
    const desc = `"${e.description.replace(/"/g, '""')}"`;
    const cat = e.category || "Other";
    const amt = e.amount;
    const paidBy = e.paidBy ? e.paidBy.name || e.paidBy.email : "Unknown";
    csv += `${date},${desc},${cat},${amt},${paidBy}\n`;
  });

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", `attachment; filename="group_${groupId}_expenses.csv"`);
  res.status(200).send(csv);
};

module.exports = {
  createExpense,
  getGroupExpenses,
  getGroupBalances,
  getDashboardData,
  updateExpense,
  deleteExpense,
  exportGroupExpenses,
};
