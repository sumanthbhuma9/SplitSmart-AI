// models/Settlement.js
// Defines the shape of a Settlement document in MongoDB
// Settlements are separate from expenses — they represent debt repayments

const mongoose = require("mongoose");
const { SETTLEMENT_STATUS } = require("../config/constants");

const SettlementSchema = new mongoose.Schema(
  {
    // Which group this settlement belongs to
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
      required: [true, "Group ID is required"],
    },

    // Who made the payment (the debtor)
    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Payer is required"],
    },

    // Who received the payment (the creditor)
    paidTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Recipient is required"],
    },

    // Settlement amount
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [0.01, "Amount must be greater than 0"],
    },

    // Optional note/description
    note: {
      type: String,
      trim: true,
      maxlength: [200, "Note cannot exceed 200 characters"],
      default: "",
    },

    // Settlement status — pending until confirmed by recipient
    status: {
      type: String,
      enum: SETTLEMENT_STATUS,
      default: "pending",
    },

    // When the settlement was confirmed
    confirmedAt: {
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
SettlementSchema.index({ groupId: 1, createdAt: -1 });
SettlementSchema.index({ paidBy: 1 });
SettlementSchema.index({ paidTo: 1 });
SettlementSchema.index({ status: 1 });

module.exports = mongoose.model("Settlement", SettlementSchema);
