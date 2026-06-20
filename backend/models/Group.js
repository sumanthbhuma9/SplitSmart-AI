// models/Group.js
// Defines the shape of a Group document in MongoDB

const mongoose = require("mongoose");

const GroupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Group name is required"],
      trim: true,
      maxlength: [100, "Group name cannot exceed 100 characters"],
    },

    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
      default: "",
    },

    // The user who created the group
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Array of user IDs who are members of this group
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  {
    timestamps: true,
  }
);

// -----------------------------------------------
// INDEXES for query performance
// -----------------------------------------------
GroupSchema.index({ members: 1 }); // Fast lookup of groups by member
GroupSchema.index({ createdBy: 1 }); // Fast lookup of groups by creator
GroupSchema.index({ createdAt: -1 }); // Fast sorting by creation date

module.exports = mongoose.model("Group", GroupSchema);
