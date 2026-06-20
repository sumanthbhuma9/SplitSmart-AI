// validators/groupValidator.js
// Joi schemas for group-related request validation

const Joi = require("joi");

const createGroupSchema = Joi.object({
  name: Joi.string().trim().min(1).max(100).required().messages({
    "string.empty": "Group name is required",
    "string.max": "Group name cannot exceed 100 characters",
    "any.required": "Group name is required",
  }),
  description: Joi.string().trim().max(500).optional().allow(""),
});

const addMemberSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required().messages({
    "string.email": "Please enter a valid email address",
    "any.required": "User email is required",
  }),
});

const groupIdParamSchema = Joi.object({
  groupId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      "string.pattern.base": "Invalid group ID format",
      "any.required": "Group ID is required",
    }),
});

module.exports = {
  createGroupSchema,
  addMemberSchema,
  groupIdParamSchema,
};
