// models/Expense.js
// Defines the shape of an Expense document in MongoDB

const mongoose = require("mongoose");
const { CATEGORIES, RECURRING_INTERVALS } = require("../config/constants");

const ExpenseSchema = new mongoose.Schema(
  {
    // Which group this expense belongs to
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
      required: [true, "Group ID is required"],
    },

    // Which user paid for this expense
    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Paid by user is required"],
    },

    // Total amount of the expense
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [0.01, "Amount must be greater than 0"],
    },

    // What the expense was for
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [200, "Description cannot exceed 200 characters"],
    },

    // Users among whom this expense is split
    splitBetween: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    // Per-person share — stored for quick balance lookup
    splitAmount: {
      type: Number,
    },

    category: {
      type: String,
      required: [true, "Category is required"],
      enum: CATEGORIES,
      default: "Other",
    },

    // ---- Soft delete support ----
    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // ---- Edit history ----
    // Stores previous versions when expense is edited
    editHistory: [
      {
        editedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        editedAt: { type: Date, default: Date.now },
        previousValues: { type: mongoose.Schema.Types.Mixed },
      },
    ],

    // ---- Recurring expenses ----
    isRecurring: {
      type: Boolean,
      default: false,
    },
    recurringInterval: {
      type: String,
      enum: RECURRING_INTERVALS,
      default: null,
    },
    nextRecurrenceDate: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// -----------------------------------------------
// INDEXES for query performance
// -----------------------------------------------
ExpenseSchema.index({ groupId: 1, createdAt: -1 }); // Primary query pattern
ExpenseSchema.index({ paidBy: 1 }); // Lookup expenses by payer
ExpenseSchema.index({ splitBetween: 1 }); // Lookup expenses by split member
ExpenseSchema.index({ groupId: 1, isDeleted: 1 }); // Filter deleted expenses
ExpenseSchema.index({ isRecurring: 1, nextRecurrenceDate: 1 }); // Recurring job queries

// -----------------------------------------------
// QUERY MIDDLEWARE: Exclude soft-deleted by default
// Applied to find, findOne, countDocuments, etc.
// -----------------------------------------------
ExpenseSchema.pre(/^find/, function (next) {
  // Allow explicit queries for deleted items via { isDeleted: true }
  if (this.getFilter().isDeleted === undefined) {
    this.where({ isDeleted: { $ne: true } });
  }
  next();
});

// -----------------------------------------------
// PRE-SAVE HOOK: Auto-calculate splitAmount
// -----------------------------------------------
ExpenseSchema.pre("save", function (next) {
  if (this.splitBetween && this.splitBetween.length > 0) {
    this.splitAmount = parseFloat(
      (this.amount / this.splitBetween.length).toFixed(2)
    );
  }
  next();
});

module.exports = mongoose.model("Expense", ExpenseSchema);
