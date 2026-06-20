// middleware/errorHandler.js
// Centralized error handling middleware
// Catches all errors thrown in route handlers and formats consistent responses

const ErrorResponse = require("../utils/errorResponse");

const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log error in development (include request ID for correlation)
  if (process.env.NODE_ENV === "development") {
    const reqId = req.requestId ? `[${req.requestId}] ` : "";
    console.error(`❌ ${reqId}Error:`, err.message);
    if (err.stack && !err.statusCode) {
      console.error(err.stack);
    }
  }

  // Mongoose bad ObjectId (CastError)
  if (err.name === "CastError") {
    const message = `Resource not found with id: ${err.value}`;
    error = new ErrorResponse(message, 404);
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    const message = `An account with this ${field} already exists`;
    error = new ErrorResponse(message, 400);
  }

  // Mongoose validation error
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((val) => val.message);
    const message = messages.join(". ");
    error = new ErrorResponse(message, 400);
  }

  // JWT errors
  if (err.name === "JsonWebTokenError") {
    error = new ErrorResponse("Invalid token. Please log in again.", 401);
  }
  if (err.name === "TokenExpiredError") {
    error = new ErrorResponse("Session expired. Please log in again.", 401);
  }

  // Malformed JSON body
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    error = new ErrorResponse("Malformed JSON in request body", 400);
  }

  // Payload too large
  if (err.type === "entity.too.large") {
    error = new ErrorResponse("Request body is too large. Maximum size is 10MB.", 413);
  }

  // MongoDB timeout errors
  if (err.name === "MongooseError" && err.message?.includes("buffering timed out")) {
    error = new ErrorResponse("Database operation timed out. Please try again.", 503);
  }
  if (err.name === "MongoServerSelectionError") {
    error = new ErrorResponse("Unable to connect to database. Please try again later.", 503);
  }

  // MongoDB network errors
  if (err.name === "MongoNetworkError") {
    error = new ErrorResponse("Database connection lost. Please try again.", 503);
  }

  // MongoDB write concern errors
  if (err.name === "MongoWriteConcernError") {
    error = new ErrorResponse("Database write failed. Please try again.", 503);
  }

  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || "Internal Server Error",
    ...(req.requestId && { requestId: req.requestId }),
    ...(process.env.NODE_ENV === "development" && {
      stack: err.stack,
    }),
  });
};

module.exports = errorHandler;
