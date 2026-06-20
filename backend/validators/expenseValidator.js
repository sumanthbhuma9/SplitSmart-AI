// validators/expenseValidator.js
// Joi schemas for expense-related request validation

const Joi = require("joi");
const { CATEGORIES } = require("../config/constants");

const objectId = Joi.string()
  .pattern(/^[0-9a-fA-F]{24}$/)
  .messages({ "string.pattern.base": "Invalid ID format" });

const createExpenseSchema = Joi.object({
  groupId: objectId.required().messages({
    "any.required": "Group ID is required",
  }),
  amount: Joi.number().positive().precision(2).required().messages({
    "number.positive": "Amount must be greater than 0",
    "any.required": "Amount is required",
  }),
  description: Joi.string().trim().min(1).max(200).required().messages({
    "string.empty": "Description is required",
    "string.max": "Description cannot exceed 200 characters",
    "any.required": "Description is required",
  }),
  splitBetween: Joi.array().items(objectId).min(1).optional().messages({
    "array.min": "At least one person must be selected for splitting",
  }),
  paidBy: objectId.optional(),
  category: Joi.string()
    .valid(...CATEGORIES)
    .default("Other")
    .messages({
      "any.only": `Category must be one of: ${CATEGORIES.join(", ")}`,
    }),
});

const updateExpenseSchema = Joi.object({
  amount: Joi.number().positive().precision(2).optional(),
  description: Joi.string().trim().min(1).max(200).optional(),
  splitBetween: Joi.array().items(objectId).min(1).optional(),
  paidBy: objectId.optional(),
  category: Joi.string()
    .valid(...CATEGORIES)
    .optional(),
}).min(1).messages({
  "object.min": "At least one field is required to update",
});

const expenseQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  category: Joi.string()
    .valid(...CATEGORIES)
    .optional(),
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().min(Joi.ref("startDate")).optional(),
  sort: Joi.string().valid("newest", "oldest", "amount_high", "amount_low").default("newest"),
});

module.exports = {
  createExpenseSchema,
  updateExpenseSchema,
  expenseQuerySchema,
};
