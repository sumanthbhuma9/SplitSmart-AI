// server.js
// Express application entry point — configures middleware, routes, and server lifecycle
const dns = require("dns");
dns.setDefaultResultOrder("ipv4first");


require("dotenv").config();
require("express-async-errors"); // Eliminates try/catch boilerplate in async handlers

const express = require("express");
const crypto = require("crypto");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const morgan = require("morgan");
const swaggerUi = require("swagger-ui-express");

const connectDB = require("./config/db");
const errorHandler = require("./middleware/errorHandler");
// Rate limiting disabled — unlimited requests allowed
// const { generalLimiter } = require("./middleware/rateLimiter");
const sanitize = require("./middleware/sanitize");
const swaggerSpec = require("./config/swagger");

// Import route modules
const authRoutes = require("./routes/authRoutes");
const groupRoutes = require("./routes/groupRoutes");
const expenseRoutes = require("./routes/expenseRoutes");
const searchRoutes = require("./routes/searchRoutes");
const settlementRoutes = require("./routes/settlementRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const aiRoutes = require("./routes/aiRoutes");

// -----------------------------------------------
// Initialize Express app
// -----------------------------------------------
const app = express();

// -----------------------------------------------
// Security middleware
// -----------------------------------------------
app.use(helmet()); // Sets various HTTP security headers
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
);

// -----------------------------------------------
// Body parsing
// -----------------------------------------------
app.use(express.json({ limit: "10mb" })); // 10MB for receipt images
app.use(express.urlencoded({ extended: true }));

// -----------------------------------------------
// NoSQL injection prevention (must come after body parsing)
// -----------------------------------------------
app.use(sanitize);

// -----------------------------------------------
// Request ID middleware — attaches a unique ID to each request
// -----------------------------------------------
app.use((req, res, next) => {
  req.requestId = crypto.randomUUID();
  res.setHeader("X-Request-Id", req.requestId);
  next();
});

// -----------------------------------------------
// Response compression
// -----------------------------------------------
app.use(compression());

// -----------------------------------------------
// Request logging (development only)
// -----------------------------------------------
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// -----------------------------------------------
// Rate limiting disabled — unlimited requests
// -----------------------------------------------
// app.use(generalLimiter);

// -----------------------------------------------
// API Routes
// -----------------------------------------------
app.use("/api/auth", authRoutes);
app.use("/api/groups", groupRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/settlements", settlementRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/ai", aiRoutes);

// -----------------------------------------------
// API Documentation (Swagger)
// -----------------------------------------------
app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: ".swagger-ui .topbar { display: none }",
  customSiteTitle: "SplitSmart AI — API Documentation",
}));

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "SplitSmart AI API is running",
    version: "2.0.0",
    timestamp: new Date().toISOString(),
  });
});

// -----------------------------------------------
// 404 handler
// -----------------------------------------------
app.use("*", (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// -----------------------------------------------
// Global error handler (must be last middleware)
// -----------------------------------------------
app.use(errorHandler);

// -----------------------------------------------
// Connect to database and start server
// -----------------------------------------------
if (process.env.NODE_ENV !== "test") {
  const PORT = process.env.PORT || 5001;
  connectDB().then(() => {
    // Start cron jobs
    const scheduleRecurringExpenses = require("./cron/recurringExpenses");
    scheduleRecurringExpenses();

    app.listen(PORT, () => {
      console.log(`\n🚀 SplitSmart AI server running on port ${PORT}`);
      console.log(`📚 API docs: http://localhost:${PORT}/api/docs`);
      console.log(`💚 Health: http://localhost:${PORT}/api/health\n`);
    });
  });
}

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("SIGTERM received. Shutting down gracefully...");
  process.exit(0);
});

// -----------------------------------------------
// Global process error handlers — prevent silent crashes
// -----------------------------------------------
process.on("unhandledRejection", (reason, promise) => {
  console.error("❌ Unhandled Promise Rejection:", reason);
  // In production, you might want to exit and let a process manager restart
  if (process.env.NODE_ENV === "production") {
    process.exit(1);
  }
});

process.on("uncaughtException", (error) => {
  console.error("❌ Uncaught Exception:", error);
  process.exit(1);
});

// Export for testing
module.exports = app;
