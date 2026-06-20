// services/notificationService.js
// Handles creation and retrieval of in-app notifications

const mongoose = require("mongoose");
const Notification = require("../models/Notification");
const { PAGINATION } = require("../config/constants");

/**
 * Create a notification for a user
 */
const createNotification = async ({ userId, type, title, message, metadata = {} }) => {
  return Notification.create({ userId, type, title, message, metadata });
};

/**
 * Create notifications for multiple users at once (e.g., all group members)
 */
const createBulkNotifications = async (userIds, { type, title, message, metadata = {} }) => {
  const notifications = userIds.map((userId) => ({
    userId,
    type,
    title,
    message,
    metadata,
  }));
  return Notification.insertMany(notifications);
};

/**
 * Get paginated notifications for a user
 */
const getNotifications = async (userId, options = {}) => {
  const {
    page = PAGINATION.DEFAULT_PAGE,
    limit = PAGINATION.DEFAULT_LIMIT,
    unreadOnly = false,
  } = options;

  const query = { userId: new mongoose.Types.ObjectId(userId) };
  if (unreadOnly) query.read = false;

  const skip = (page - 1) * limit;

  const [notifications, total] = await Promise.all([
    Notification.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Notification.countDocuments(query),
  ]);

  return {
    notifications,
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
 * Get unread notification count
 */
const getUnreadCount = async (userId) => {
  return Notification.countDocuments({
    userId: new mongoose.Types.ObjectId(userId),
    read: false,
  });
};

/**
 * Mark a single notification as read
 */
const markAsRead = async (notificationId, userId) => {
  return Notification.findOneAndUpdate(
    {
      _id: notificationId,
      userId: new mongoose.Types.ObjectId(userId),
    },
    { read: true },
    { new: true }
  );
};

/**
 * Mark all notifications as read for a user
 */
const markAllAsRead = async (userId) => {
  return Notification.updateMany(
    { userId: new mongoose.Types.ObjectId(userId), read: false },
    { read: true }
  );
};

// -----------------------------------------------
// Convenience methods for common notification patterns
// -----------------------------------------------

const notifyExpenseAdded = async (groupMembers, { expensePayer, description, amount, groupId, groupName }) => {
  // Notify all group members except the payer
  const recipients = groupMembers.filter((id) => id.toString() !== expensePayer.toString());
  if (recipients.length === 0) return;

  return createBulkNotifications(recipients, {
    type: "expense_added",
    title: "New Expense Added",
    message: `${description} — ₹${amount} in ${groupName}`,
    metadata: { groupId, amount },
  });
};

const notifyMemberAdded = async (groupMembers, { newMemberName, groupId, groupName }) => {
  return createBulkNotifications(groupMembers, {
    type: "member_added",
    title: "New Member Joined",
    message: `${newMemberName} was added to ${groupName}`,
    metadata: { groupId },
  });
};

const notifySettlementCompleted = async (recipientId, { payerName, amount, groupId, groupName }) => {
  return createNotification({
    userId: recipientId,
    type: "settlement_completed",
    title: "Settlement Received",
    message: `${payerName} paid you ₹${amount} in ${groupName}`,
    metadata: { groupId, amount },
  });
};

module.exports = {
  createNotification,
  createBulkNotifications,
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  notifyExpenseAdded,
  notifyMemberAdded,
  notifySettlementCompleted,
};
