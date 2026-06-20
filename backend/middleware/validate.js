// middleware/validate.js
// Generic Joi validation middleware factory
// Usage: router.post("/", validate(schema), controller)

const Joi = require("joi");

/**
 * Creates an Express middleware that validates req.body against a Joi schema.
 * On failure, returns a 400 response with structured validation errors.
 *
 * @param {Joi.ObjectSchema} schema - Joi validation schema
 * @param {string} [source="body"] - Request property to validate ("body", "params", "query")
 * @returns {Function} Express middleware
 */
const validate = (schema, source = "body") => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false, // Collect ALL errors, not just the first
      stripUnknown: true, // Remove fields not in schema
      allowUnknown: false,
    });

    if (error) {
      const errors = error.details.map((detail) => ({
        field: detail.path.join("."),
        message: detail.message.replace(/"/g, ""),
      }));

      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors,
      });
    }

    // Replace req[source] with sanitized, validated values
    req[source] = value;
    next();
  };
};

module.exports = validate;
