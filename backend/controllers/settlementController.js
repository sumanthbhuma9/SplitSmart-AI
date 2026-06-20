// controllers/settlementController.js
// HTTP handlers for settlement operations

const Group = require("../models/Group");
const ErrorResponse = require("../utils/errorResponse");
const settlementService = require("../services/settlementService");
const notificationService = require("../services/notificationService");

const createSettlement = async (req, res, next) => {
  const { groupId, paidTo, amount, note } = req.body;

  const group = await Group.findById(groupId).populate("members", "name email");
  if (!group) return next(new ErrorResponse("Group not found", 404));

  const isMember = group.members.some((m) => m._id.toString() === req.user._id.toString());
  if (!isMember) return next(new ErrorResponse("You are not a member of this group", 403));

  const recipientIsMember = group.members.some((m) => m._id.toString() === paidTo);
  if (!recipientIsMember) return next(new ErrorResponse("Recipient is not a member of this group", 400));

  if (req.user._id.toString() === paidTo) {
    return next(new ErrorResponse("Cannot settle with yourself", 400));
  }

  const settlement = await settlementService.createSettlement({
    groupId,
    paidBy: req.user._id,
    paidTo,
    amount,
    note,
  });

  // Notify recipient
  const payerName = req.user.name || req.user.email;
  notificationService.notifySettlementCompleted(paidTo, {
    payerName,
    amount,
    groupId: group._id,
    groupName: group.name,
  }).catch((err) => console.error("Notification error:", err.message));

  res.status(201).json({ success: true, message: "Settlement recorded", settlement });
};

const confirmSettlement = async (req, res, next) => {
  const settlement = await settlementService.confirmSettlement(req.params.id, req.user._id);
  if (!settlement) return next(new ErrorResponse("Settlement not found", 404));
  res.status(200).json({ success: true, message: "Settlement confirmed", settlement });
};

const getSettlementHistory = async (req, res, next) => {
  const { groupId } = req.params;
  const group = await Group.findById(groupId);
  if (!group) return next(new ErrorResponse("Group not found", 404));

  const isMember = group.members.some((m) => m.toString() === req.user._id.toString());
  if (!isMember) return next(new ErrorResponse("Access denied", 403));

  const result = await settlementService.getSettlementHistory(groupId, {
    page: parseInt(req.query.page) || 1,
    limit: parseInt(req.query.limit) || 20,
  });

  res.status(200).json({ success: true, ...result });
};

const getOptimizedSettlements = async (req, res, next) => {
  const { groupId } = req.params;
  const group = await Group.findById(groupId).populate("members", "name email");
  if (!group) return next(new ErrorResponse("Group not found", 404));

  const isMember = group.members.some((m) => m._id.toString() === req.user._id.toString());
  if (!isMember) return next(new ErrorResponse("Access denied", 403));

  const transactions = await settlementService.getOptimizedSettlements(groupId);
  res.status(200).json({ success: true, transactions });
};

const getSettlementReport = async (req, res, next) => {
  const { groupId } = req.params;
  const group = await Group.findById(groupId);
  if (!group) return next(new ErrorResponse("Group not found", 404));

  const isMember = group.members.some((m) => m.toString() === req.user._id.toString());
  if (!isMember) return next(new ErrorResponse("Access denied", 403));

  const report = await settlementService.generateSettlementReport(groupId);
  res.status(200).json({ success: true, report });
};

module.exports = { createSettlement, confirmSettlement, getSettlementHistory, getOptimizedSettlements, getSettlementReport };
