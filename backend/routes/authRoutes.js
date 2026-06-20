// routes/authRoutes.js
// Authentication routes with validation — no rate limiting (unlimited requests)

const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  refreshTokenSchema,
} = require("../validators/authValidator");
const {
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
} = require("../controllers/authController");

// Public routes — unlimited requests
router.post("/register", validate(registerSchema), registerUser);
router.post("/login", validate(loginSchema), loginUser);
router.post("/refresh-token", validate(refreshTokenSchema), refreshAccessToken);
router.post("/forgot-password", validate(forgotPasswordSchema), forgotPassword);
router.post("/reset-password", validate(resetPasswordSchema), resetPassword);

// Protected routes
router.get("/profile", protect, getUserProfile);
router.put("/profile", protect, validate(updateProfileSchema), updateUserProfile);
router.post("/logout", protect, logoutUser);
router.post("/request-delete-account", protect, requestDeleteAccount);
router.delete("/delete-account", protect, confirmDeleteAccount);

module.exports = router;
