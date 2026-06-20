// controllers/authController.js
// Handles all HTTP logic for authentication routes
// Business logic is delegated to services where appropriate

const crypto = require("crypto");
const User = require("../models/User");
const Group = require("../models/Group");
const Expense = require("../models/Expense");
const generateToken = require("../utils/generateToken");
const { generateRefreshToken, hashToken } = require("../utils/generateToken");
const ErrorResponse = require("../utils/errorResponse");
const sendEmail = require("../utils/emailService");

// -----------------------------------------------
// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
// -----------------------------------------------
const registerUser = async (req, res, next) => {
  // Joi validation already handled by middleware
  const { name, email, password } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return next(new ErrorResponse("An account with this email already exists", 400));
  }

  // Create new user (password hashing handled by pre-save hook)
  const user = await User.create({ name, email, password });

  // Generate tokens
  const accessToken = generateToken(user._id);
  const { raw: refreshToken, hashed } = generateRefreshToken();

  // Store hashed refresh token
  user.refreshTokens.push({ token: hashed });
  await user.save();

  res.status(201).json({
    success: true,
    message: "Account created successfully",
    token: accessToken,
    refreshToken,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    },
  });
};

// -----------------------------------------------
// @desc    Login user and return JWT token
// @route   POST /api/auth/login
// @access  Public
// -----------------------------------------------
const loginUser = async (req, res, next) => {
  const { email, password } = req.body;

  // Find user with password field included
  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    return next(new ErrorResponse("Invalid email or password", 401));
  }

  // Verify password
  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    return next(new ErrorResponse("Invalid email or password", 401));
  }

  // Generate tokens
  const accessToken = generateToken(user._id);
  const { raw: refreshToken, hashed } = generateRefreshToken();

  // Store refresh token (limit to 5 active tokens per user)
  user.refreshTokens = user.refreshTokens.slice(-4);
  user.refreshTokens.push({ token: hashed });
  await user.save();

  res.status(200).json({
    success: true,
    message: "Logged in successfully",
    token: accessToken,
    refreshToken,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    },
  });
};

// -----------------------------------------------
// @desc    Refresh access token using refresh token
// @route   POST /api/auth/refresh-token
// @access  Public
// -----------------------------------------------
const refreshAccessToken = async (req, res, next) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return next(new ErrorResponse("Refresh token is required", 400));
  }

  const hashed = hashToken(refreshToken);

  // Find user with this refresh token
  const user = await User.findOne({ "refreshTokens.token": hashed });
  if (!user) {
    return next(new ErrorResponse("Invalid refresh token", 401));
  }

  // Remove old refresh token, generate new pair (token rotation)
  user.refreshTokens = user.refreshTokens.filter((t) => t.token !== hashed);
  const newAccessToken = generateToken(user._id);
  const { raw: newRefreshToken, hashed: newHashed } = generateRefreshToken();

  user.refreshTokens.push({ token: newHashed });
  await user.save();

  res.status(200).json({
    success: true,
    token: newAccessToken,
    refreshToken: newRefreshToken,
  });
};

// -----------------------------------------------
// @desc    Logout — invalidate refresh token
// @route   POST /api/auth/logout
// @access  Private
// -----------------------------------------------
const logoutUser = async (req, res, next) => {
  const { refreshToken } = req.body;

  if (refreshToken) {
    const hashed = hashToken(refreshToken);
    await User.updateOne(
      { _id: req.user._id },
      { $pull: { refreshTokens: { token: hashed } } }
    );
  }

  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};

// -----------------------------------------------
// @desc    Get logged-in user's profile with statistics
// @route   GET /api/auth/profile
// @access  Private
// -----------------------------------------------
const getUserProfile = async (req, res, next) => {
  const user = req.user;
  const userId = user._id;

  // Use aggregation for profile stats instead of in-memory computation
  const groups = await Group.find({ members: userId });
  const groupIds = groups.map((g) => g._id);

  let totalSpent = 0;
  let thisMonthSpent = 0;

  if (groupIds.length > 0) {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [allTimeResult] = await Expense.aggregate([
      { $match: { groupId: { $in: groupIds }, splitBetween: userId, isDeleted: { $ne: true } } },
      { $project: { share: { $divide: ["$amount", { $size: "$splitBetween" }] } } },
      { $group: { _id: null, total: { $sum: "$share" } } },
    ]);

    const [monthResult] = await Expense.aggregate([
      {
        $match: {
          groupId: { $in: groupIds },
          splitBetween: userId,
          isDeleted: { $ne: true },
          createdAt: { $gte: monthStart },
        },
      },
      { $project: { share: { $divide: ["$amount", { $size: "$splitBetween" }] } } },
      { $group: { _id: null, total: { $sum: "$share" } } },
    ]);

    totalSpent = allTimeResult?.total || 0;
    thisMonthSpent = monthResult?.total || 0;
  }

  res.status(200).json({
    success: true,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    },
    stats: {
      groupsJoined: groups.length,
      totalSpent: parseFloat(totalSpent.toFixed(2)),
      thisMonthSpent: parseFloat(thisMonthSpent.toFixed(2)),
    },
  });
};

// -----------------------------------------------
// @desc    Forgot Password
// @route   POST /api/auth/forgot-password
// @access  Public
// -----------------------------------------------
const forgotPassword = async (req, res, next) => {
  const { email } = req.body;

  const user = await User.findOne({ email });
  if (!user) {
    return next(new ErrorResponse("No user found with this email address", 404));
  }

  // Generate random 6-digit reset code
  const resetCode = Math.floor(100000 + Math.random() * 900000).toString();

  // Hash the code before storing (security best practice)
  const hashedToken = crypto
    .createHash("sha256")
    .update(resetCode)
    .digest("hex");

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 minutes
  await user.save();

  // Attempt to send the email
  try {
    await sendEmail({
      email: user.email,
      subject: "SplitSmart AI - Password Reset Verification Code",
      message: `Your password reset verification code is: ${resetCode}\n\nThis code will expire in 10 minutes. If you did not request this, please ignore this email.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
          <h2 style="color: #0ea5e9; text-align: center;">SplitSmart AI</h2>
          <p>We received a request to reset your password. Use the verification code below to securely set up a new password.</p>
          <div style="background-color: #f8fafc; padding: 15px; border-radius: 8px; text-align: center; margin: 20px 0;">
            <h1 style="letter-spacing: 5px; color: #334155; margin: 0;">${resetCode}</h1>
          </div>
          <p style="color: #64748b; font-size: 14px; text-align: center;">This code will expire in 10 minutes.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="color: #94a3b8; font-size: 12px; text-align: center;">If you didn't request a password reset, you can safely ignore this email.</p>
        </div>
      `,
    });

    res.status(200).json({
      success: true,
      message: "Password reset code has been sent to your email",
      // Only return code in development mode for testing convenience
      ...(process.env.NODE_ENV === "development" && { resetCode }),
    });
  } catch (error) {
    console.error("Email sending failed:", error);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save({ validateBeforeSave: false });

    return next(new ErrorResponse("Email could not be sent. Please check your SMTP configuration.", 500));
  }
};

// -----------------------------------------------
// @desc    Reset Password
// @route   POST /api/auth/reset-password
// @access  Public
// -----------------------------------------------
const resetPassword = async (req, res, next) => {
  const { email, token, password } = req.body;

  const hashedToken = crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");

  const user = await User.findOne({
    email,
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  });

  if (!user) {
    return next(new ErrorResponse("Invalid or expired password reset verification code", 400));
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  user.refreshTokens = []; // Force re-login on all devices after password reset
  await user.save();

  res.status(200).json({
    success: true,
    message: "Password has been reset successfully. You can now log in.",
  });
};

// -----------------------------------------------
// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
// -----------------------------------------------
const updateUserProfile = async (req, res, next) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    return next(new ErrorResponse("User not found", 404));
  }

  if (req.body.name) user.name = req.body.name;

  if (req.body.email && req.body.email !== user.email) {
    const emailExists = await User.findOne({ email: req.body.email });
    if (emailExists) {
      return next(new ErrorResponse("An account with this email already exists", 400));
    }
    user.email = req.body.email;
  }

  if (req.body.password) {
    user.password = req.body.password;
  }

  const updatedUser = await user.save();
  const token = generateToken(updatedUser._id);

  res.status(200).json({
    success: true,
    message: "Profile updated successfully",
    token,
    user: {
      id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      createdAt: updatedUser.createdAt,
    },
  });
};

// -----------------------------------------------
// @desc    Request Account Deletion (Sends OTP)
// @route   POST /api/auth/request-delete-account
// @access  Private
// -----------------------------------------------
const requestDeleteAccount = async (req, res, next) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    return next(new ErrorResponse("User not found", 404));
  }

  // Generate random 6-digit verification code
  const resetCode = Math.floor(100000 + Math.random() * 900000).toString();

  const hashedToken = crypto
    .createHash("sha256")
    .update(resetCode)
    .digest("hex");

  user.deleteAccountToken = hashedToken;
  user.deleteAccountExpire = Date.now() + 10 * 60 * 1000; // 10 minutes
  await user.save({ validateBeforeSave: false });

  try {
    await sendEmail({
      email: user.email,
      subject: "SplitSmart AI - Account Deletion Verification Code",
      message: `Your account deletion verification code is: ${resetCode}\n\nThis code will expire in 10 minutes. If you did not request this, please ignore this email and secure your account.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #fee2e2; border-radius: 10px;">
          <h2 style="color: #ef4444; text-align: center;">Account Deletion Request</h2>
          <p>We received a request to permanently delete your SplitSmart AI account. Use the verification code below to confirm this irreversible action.</p>
          <div style="background-color: #fef2f2; padding: 15px; border-radius: 8px; text-align: center; margin: 20px 0;">
            <h1 style="letter-spacing: 5px; color: #7f1d1d; margin: 0;">${resetCode}</h1>
          </div>
          <p style="color: #64748b; font-size: 14px; text-align: center;">This code will expire in 10 minutes.</p>
          <hr style="border: none; border-top: 1px solid #fee2e2; margin: 20px 0;" />
          <p style="color: #ef4444; font-size: 12px; text-align: center; font-weight: bold;">If you didn't request this, ignore this email and change your password immediately.</p>
        </div>
      `,
    });

    res.status(200).json({
      success: true,
      message: "Deletion verification code has been sent to your email",
      ...(process.env.NODE_ENV === "development" && { resetCode }),
    });
  } catch (error) {
    console.error("Email sending failed:", error);
    user.deleteAccountToken = undefined;
    user.deleteAccountExpire = undefined;
    await user.save({ validateBeforeSave: false });

    return next(new ErrorResponse("Email could not be sent. Please check your SMTP configuration.", 500));
  }
};

// -----------------------------------------------
// @desc    Confirm Account Deletion (Verify OTP & Anonymize)
// @route   DELETE /api/auth/delete-account
// @access  Private
// -----------------------------------------------
const confirmDeleteAccount = async (req, res, next) => {
  const { token } = req.body;

  if (!token) {
    return next(new ErrorResponse("Verification code is required", 400));
  }

  const hashedToken = crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");

  const user = await User.findOne({
    _id: req.user._id,
    deleteAccountToken: hashedToken,
    deleteAccountExpire: { $gt: Date.now() },
  });

  if (!user) {
    return next(new ErrorResponse("Invalid or expired verification code", 400));
  }

  // Anonymize user to preserve data integrity for other users' ledgers
  user.name = "Deleted User";
  user.email = `deleted_${user._id}@splitsmart.local`;
  user.password = crypto.randomBytes(32).toString("hex"); // Un-guessable password
  user.refreshTokens = [];
  user.deleteAccountToken = undefined;
  user.deleteAccountExpire = undefined;
  
  await user.save({ validateBeforeSave: false });

  res.status(200).json({
    success: true,
    message: "Your account has been permanently deleted.",
  });
};

module.exports = {
  registerUser,
  loginUser,
  refreshAccessToken,
  logoutUser,
  getUserProfile,
  forgotPassword,
  resetPassword,
  updateUserProfile,
  requestDeleteAccount,
  confirmDeleteAccount,
};