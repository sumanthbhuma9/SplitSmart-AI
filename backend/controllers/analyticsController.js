// controllers/analyticsController.js
// HTTP handlers for analytics and reporting endpoints

const analyticsService = require("../services/analyticsService");

const getMonthlyReport = async (req, res, next) => {
  const { year, month } = req.params;
  const report = await analyticsService.getMonthlyReport(
    req.user._id,
    parseInt(year),
    parseInt(month)
  );
  res.status(200).json({ success: true, report });
};

const getCategoryTrends = async (req, res, next) => {
  const months = parseInt(req.query.months) || 6;
  const trends = await analyticsService.getCategoryTrends(req.user._id, months);
  res.status(200).json({ success: true, trends });
};

const getSpendingTrends = async (req, res, next) => {
  const months = parseInt(req.query.months) || 12;
  const trends = await analyticsService.getSpendingTrends(req.user._id, months);
  res.status(200).json({ success: true, trends });
};

module.exports = { getMonthlyReport, getCategoryTrends, getSpendingTrends };
