// models/User.js
// Defines the shape of a User document in MongoDB

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      maxlength: [50, "Name cannot exceed 50 characters"],
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        // RFC 5322 compliant — supports + signs, subdomains, etc.
        /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/,
        "Please enter a valid email address",
      ],
    },

    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false, // Excluded from queries by default
    },

    // Refresh tokens — array of hashed tokens for multi-device support
    refreshTokens: [
      {
        token: { type: String, required: true },
        createdAt: { type: Date, default: Date.now, expires: "30d" },
      },
    ],

    // Track when password was last changed — used to invalidate old JWTs
    passwordChangedAt: {
      type: Date,
      default: null,
    },

    resetPasswordToken: String,
    resetPasswordExpire: Date,

    deleteAccountToken: String,
    deleteAccountExpire: Date,
  },
  {
    timestamps: true,
  }
);

// -----------------------------------------------
// INDEXES for query performance
// -----------------------------------------------
UserSchema.index({ resetPasswordToken: 1 });

// -----------------------------------------------
// PRE-SAVE HOOK: Hash password before saving
// -----------------------------------------------
UserSchema.pre("save", async function (next) {
  if (!this.isModified("password")) {
    return next();
  }
  const salt = await bcrypt.genSalt(12); // 12 rounds for stronger hashing
  this.password = await bcrypt.hash(this.password, salt);

  // Record password change timestamp (skip for brand-new documents)
  if (!this.isNew) {
    this.passwordChangedAt = new Date(Date.now() - 1000); // -1s to avoid race with JWT
  }
  next();
});

// -----------------------------------------------
// INSTANCE METHOD: Compare entered password with hashed password
// -----------------------------------------------
UserSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// -----------------------------------------------
// INSTANCE METHOD: Check if password was changed after a JWT was issued
// -----------------------------------------------
UserSchema.methods.changedPasswordAfter = function (jwtTimestamp) {
  if (this.passwordChangedAt) {
    const changedTimestamp = Math.floor(this.passwordChangedAt.getTime() / 1000);
    return jwtTimestamp < changedTimestamp;
  }
  return false; // Password was never changed after initial creation
};

module.exports = mongoose.model("User", UserSchema);
