// routes/searchRoutes.js
// Global search across expenses using MongoDB queries (not in-memory filtering)

const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const Expense = require("../models/Expense");
const Group = require("../models/Group");

router.get("/", protect, async (req, res) => {
  const { q, groupId, category, page = 1, limit = 20 } = req.query;
  const userId = req.user._id;

  if (!q || q.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: "Search query 'q' is required",
    });
  }

  // Find groups the user belongs to
  const groups = await Group.find({ members: userId }).select("_id name");
  const groupIds = groups.map((g) => g._id);

  if (groupIds.length === 0) {
    return res.status(200).json({ success: true, results: [], total: 0 });
  }

  // Escape regex special characters to prevent crashes
  const escapeRegex = (string) => string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const safeQ = escapeRegex(q);

  // Find groups whose name matches the search query
  const matchingGroupIds = groups
    .filter((g) => new RegExp(safeQ, "i").test(g.name))
    .map((g) => g._id);

  // Build query using MongoDB $regex
  const query = {
    groupId: groupId ? groupId : { $in: groupIds },
    isDeleted: { $ne: true },
    $or: [
      { description: { $regex: safeQ, $options: "i" } },
      { category: { $regex: safeQ, $options: "i" } },
    ],
  };

  // If search matches any group names, include all expenses from those groups
  if (matchingGroupIds.length > 0) {
    query.$or.push({ groupId: { $in: matchingGroupIds } });
  }

  if (category) query.category = category;

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [results, total] = await Promise.all([
    Expense.find(query)
      .populate("paidBy", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit)),
    Expense.countDocuments(query),
  ]);

  // Enrich with group names
  const groupMap = {};
  groups.forEach((g) => { groupMap[g._id.toString()] = g.name; });

  const enrichedResults = results.map((e) => ({
    _id: e._id,
    description: e.description,
    amount: e.amount,
    category: e.category,
    group: groupMap[e.groupId.toString()] || "Unknown Group",
    groupId: e.groupId,
    paidBy: e.paidBy?.name || e.paidBy?.email || "Someone",
    date: e.createdAt,
  }));

  res.status(200).json({
    success: true,
    results: enrichedResults,
    total,
    page: parseInt(page),
    pages: Math.ceil(total / parseInt(limit)),
  });
});

module.exports = router;
