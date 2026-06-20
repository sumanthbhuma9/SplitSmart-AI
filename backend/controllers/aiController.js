// controllers/aiController.js
// HTTP handlers for AI-powered features

const aiService = require("../services/aiService");
const ErrorResponse = require("../utils/errorResponse");

const categorizeExpense = async (req, res, next) => {
  const { description } = req.body;
  if (!description) return next(new ErrorResponse("Description is required", 400));
  const result = await aiService.categorizeExpense(description);
  res.status(200).json({ success: true, ...result });
};

const scanReceipt = async (req, res, next) => {
  const { image, mimeType } = req.body;
  if (!image) return next(new ErrorResponse("Image data (base64) is required", 400));
  const result = await aiService.scanReceipt(image, mimeType || "image/jpeg");
  if (!result.success) {
    return res.status(422).json({ success: false, message: result.error });
  }
  res.status(200).json({ success: true, data: result.data });
};

const getInsights = async (req, res, next) => {
  const result = await aiService.getSpendingInsights(req.user._id);
  res.status(200).json({ success: true, ...result });
};

const predictExpenses = async (req, res, next) => {
  const result = await aiService.predictMonthlyExpense(req.user._id);
  res.status(200).json({ success: true, prediction: result });
};

const chat = async (req, res, next) => {
  const { message, history } = req.body;
  if (!message) return next(new ErrorResponse("Message is required", 400));
  const result = await aiService.chatWithAssistant(req.user._id, message, history || []);
  res.status(200).json({ success: true, ...result });
};

module.exports = { categorizeExpense, scanReceipt, getInsights, predictExpenses, chat };
