// validators/settlementValidator.js
// Joi schemas for settlement-related request validation

const Joi = require("joi");

const objectId = Joi.string()
  .pattern(/^[0-9a-fA-F]{24}$/)
  .messages({ "string.pattern.base": "Invalid ID format" });

const createSettlementSchema = Joi.object({
  groupId: objectId.required().messages({
    "any.required": "Group ID is required",
  }),
  paidTo: objectId.required().messages({
    "any.required": "Recipient ID is required",
  }),
  amount: Joi.number().positive().precision(2).required().messages({
    "number.positive": "Amount must be greater than 0",
    "any.required": "Amount is required",
  }),
  note: Joi.string().trim().max(200).optional().allow("").messages({
    "string.max": "Note cannot exceed 200 characters",
  }),
});

const settlementQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

module.exports = {
  createSettlementSchema,
  settlementQuerySchema,
};
