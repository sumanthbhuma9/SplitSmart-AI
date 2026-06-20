// controllers/notificationController.js
// HTTP handlers for notification operations

const notificationService = require("../services/notificationService");

const getNotifications = async (req, res, next) => {
  const result = await notificationService.getNotifications(req.user._id, {
    page: parseInt(req.query.page) || 1,
    limit: parseInt(req.query.limit) || 20,
    unreadOnly: req.query.unreadOnly === "true",
  });
  res.status(200).json({ success: true, ...result });
};

const getUnreadCount = async (req, res, next) => {
  const count = await notificationService.getUnreadCount(req.user._id);
  res.status(200).json({ success: true, count });
};

const markAsRead = async (req, res, next) => {
  const notification = await notificationService.markAsRead(req.params.id, req.user._id);
  if (!notification) {
    return res.status(404).json({ success: false, message: "Notification not found" });
  }
  res.status(200).json({ success: true, notification });
};

const markAllAsRead = async (req, res, next) => {
  await notificationService.markAllAsRead(req.user._id);
  res.status(200).json({ success: true, message: "All notifications marked as read" });
};

module.exports = { getNotifications, getUnreadCount, markAsRead, markAllAsRead };
