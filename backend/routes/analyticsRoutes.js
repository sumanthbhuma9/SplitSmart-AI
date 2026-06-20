// routes/analyticsRoutes.js
// Analytics and reporting routes

const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
  getMonthlyReport,
  getCategoryTrends,
  getSpendingTrends,
} = require("../controllers/analyticsController");

router.use(protect);

router.get("/monthly/:year/:month", getMonthlyReport);
router.get("/category-trends", getCategoryTrends);
router.get("/spending-trends", getSpendingTrends);

module.exports = router;
