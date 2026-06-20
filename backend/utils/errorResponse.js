// utils/errorResponse.js
// Custom error class that extends the built-in Error class
// Allows us to set an HTTP status code along with the error message

class ErrorResponse extends Error {
  /**
   * @param {string} message - Human-readable error message
   * @param {number} statusCode - HTTP status code (e.g., 400, 401, 404, 500)
   */
  constructor(message, statusCode) {
    super(message); // Call the parent Error class with the message
    this.statusCode = statusCode;
  }
}

module.exports = ErrorResponse;
