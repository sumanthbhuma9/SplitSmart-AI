// models/Notification.js
// Defines the shape of a Notification document in MongoDB
// In-app notification system for expense, group, and settlement events

const mongoose = require("mongoose");
const { NOTIFICATION_TYPES } = require("../config/constants");

const NotificationSchema = new mongoose.Schema(
  {
    // Which user this notification is for
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Notification type — determines icon and behavior in frontend
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
    },

    // Display title
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    // Display message/body
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    // Additional metadata for frontend routing/display
    // e.g. { groupId: "...", expenseId: "...", settlementId: "..." }
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    // Read status
    read: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// -----------------------------------------------
// INDEXES for query performance
// -----------------------------------------------
NotificationSchema.index({ userId: 1, createdAt: -1 }); // Primary query pattern
NotificationSchema.index({ userId: 1, read: 1 }); // Unread count query

module.exports = mongoose.model("Notification", NotificationSchema);
