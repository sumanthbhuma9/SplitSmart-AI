// middleware/authMiddleware.js
// JWT authentication middleware — protects routes that require login

const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * protect - Verifies the JWT from the Authorization header
 * and attaches the user document to req.user
 */
const protect = async (req, res, next) => {
  try {
    let token;

    // Extract token from "Bearer <token>" header
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Not authorized. No token provided.",
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach user to request (exclude sensitive fields)
    const user = await User.findById(decoded.id).select(
      "-refreshTokens -resetPasswordToken -resetPasswordExpire"
    );
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User belonging to this token no longer exists.",
      });
    }

    // Check if user changed password after the token was issued
    if (user.changedPasswordAfter(decoded.iat)) {
      return res.status(401).json({
        success: false,
        message: "Password recently changed. Please log in again.",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Not authorized. Token failed.",
    });
  }
};

module.exports = { protect };

