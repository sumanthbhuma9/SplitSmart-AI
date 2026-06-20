// routes/aiRoutes.js
// AI-powered feature routes — no rate limiting (unlimited requests)

const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
  categorizeExpense,
  scanReceipt,
  getInsights,
  predictExpenses,
  chat,
} = require("../controllers/aiController");

router.use(protect);

router.post("/categorize", categorizeExpense);
router.post("/scan-receipt", scanReceipt);
router.get("/insights", getInsights);
router.get("/predict", predictExpenses);
router.post("/chat", chat);

module.exports = router;
