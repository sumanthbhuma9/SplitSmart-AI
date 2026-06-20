// controllers/groupController.js
// Handles all HTTP logic for group-related routes

const Group = require("../models/Group");
const User = require("../models/User");
const Expense = require("../models/Expense");
const ErrorResponse = require("../utils/errorResponse");
const { calculateGroupBalance } = require("../services/balanceService");
const notificationService = require("../services/notificationService");

// -----------------------------------------------
// @desc    Create a new group
// @route   POST /api/groups
// @access  Private
// -----------------------------------------------
const createGroup = async (req, res, next) => {
  const { name, description } = req.body;

  const group = await Group.create({
    name,
    description: description || "",
    createdBy: req.user._id,
    members: [req.user._id],
  });

  await group.populate("members", "name email");
  await group.populate("createdBy", "name email");

  res.status(201).json({
    success: true,
    message: "Group created successfully",
    group,
  });
};

// -----------------------------------------------
// @desc    Add a member to an existing group
// @route   POST /api/groups/:groupId/add-member
// @access  Private (members only)
// -----------------------------------------------
const addMember = async (req, res, next) => {
  const { groupId } = req.params;
  const { email } = req.body;

  const group = await Group.findById(groupId);
  if (!group) {
    return next(new ErrorResponse("Group not found", 404));
  }

  // Verify requesting user is a member
  const isGroupMember = group.members.some(
    (memberId) => memberId.toString() === req.user._id.toString()
  );
  if (!isGroupMember) {
    return next(new ErrorResponse("You are not a member of this group", 403));
  }

  // Find user to add
  const userToAdd = await User.findOne({ email });
  if (!userToAdd) {
    return next(new ErrorResponse(`No user found with email: ${email}`, 404));
  }

  // Check if already a member
  const alreadyMember = group.members.some(
    (memberId) => memberId.toString() === userToAdd._id.toString()
  );
  if (alreadyMember) {
    return next(
      new ErrorResponse(`${userToAdd.name} is already a member of this group`, 400)
    );
  }

  // Add member
  group.members.push(userToAdd._id);
  await group.save();

  await group.populate("members", "name email");
  await group.populate("createdBy", "name email");

  // Send notification to existing members about the new member
  const otherMembers = group.members
    .map((m) => m._id)
    .filter((id) => id.toString() !== req.user._id.toString());

  notificationService.notifyMemberAdded(otherMembers, {
    newMemberName: userToAdd.name,
    groupId: group._id,
    groupName: group.name,
  }).catch((err) => console.error("Notification error:", err.message));

  res.status(200).json({
    success: true,
    message: `${userToAdd.name} added to the group successfully`,
    group,
  });
};

// -----------------------------------------------
// @desc    Get a single group with members
// @route   GET /api/groups/:groupId
// @access  Private (members only)
// -----------------------------------------------
const getGroup = async (req, res, next) => {
  const group = await Group.findById(req.params.groupId)
    .populate("members", "name email")
    .populate("createdBy", "name email");

  if (!group) {
    return next(new ErrorResponse("Group not found", 404));
  }

  const isMember = group.members.some(
    (m) => m._id.toString() === req.user._id.toString()
  );
  if (!isMember) {
    return next(new ErrorResponse("Access denied. You are not a member of this group", 403));
  }

  res.status(200).json({
    success: true,
    group,
  });
};

// -----------------------------------------------
// @desc    Get all groups the logged-in user belongs to
// @route   GET /api/groups
// @access  Private
// -----------------------------------------------
const getMyGroups = async (req, res, next) => {
  const groups = await Group.find({ members: req.user._id })
    .populate("members", "name email")
    .populate("createdBy", "name email")
    .sort({ createdAt: -1 })
    .lean(); // Use lean() for read-only — returns plain JS objects (~3x faster)

  if (groups.length === 0) {
    return res.status(200).json({ success: true, count: 0, groups: [] });
  }

  const groupIds = groups.map((g) => g._id);

  // Batch: single aggregation for ALL group totals (eliminates N+1 per-group queries)
  const totalsByGroup = await Expense.aggregate([
    { $match: { groupId: { $in: groupIds }, isDeleted: { $ne: true } } },
    { $group: { _id: "$groupId", total: { $sum: "$amount" } } },
  ]).option({ maxTimeMS: 10000 });

  const totalsMap = {};
  totalsByGroup.forEach((t) => {
    totalsMap[t._id.toString()] = t.total;
  });

  // Calculate balance for each group (these still require per-group queries due to settlements)
  const enrichedGroups = await Promise.all(
    groups.map(async (group) => {
      const totalExpenses = totalsMap[group._id.toString()] || 0;
      const balance = await calculateGroupBalance(group._id, req.user._id);

      return {
        ...group,
        totalExpenses,
        balance,
      };
    })
  );

  res.status(200).json({
    success: true,
    count: enrichedGroups.length,
    groups: enrichedGroups,
  });
};

// -----------------------------------------------
// @desc    Delete a group and its expenses
// @route   DELETE /api/groups/:groupId
// @access  Private (creator only)
// -----------------------------------------------
const deleteGroup = async (req, res, next) => {
  const { groupId } = req.params;

  const group = await Group.findById(groupId);
  if (!group) {
    return next(new ErrorResponse("Group not found", 404));
  }

  // Only the creator can delete a group (not any member)
  if (group.createdBy.toString() !== req.user._id.toString()) {
    return next(new ErrorResponse("Only the group creator can delete this group", 403));
  }

  // Soft-delete all expenses in the group
  await Expense.updateMany(
    { groupId },
    { isDeleted: true, deletedAt: new Date(), deletedBy: req.user._id }
  );

  // Delete the group itself
  await Group.findByIdAndDelete(groupId);

  res.status(200).json({
    success: true,
    message: "Group and all its expenses deleted successfully",
  });
};

module.exports = { createGroup, addMember, getGroup, getMyGroups, deleteGroup };
