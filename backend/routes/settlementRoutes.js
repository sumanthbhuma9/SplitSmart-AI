// routes/settlementRoutes.js
// Settlement management routes with validation

const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { createSettlementSchema } = require("../validators/settlementValidator");
const {
  createSettlement,
  confirmSettlement,
  getSettlementHistory,
  getOptimizedSettlements,
  getSettlementReport,
} = require("../controllers/settlementController");

router.use(protect);

router.post("/", validate(createSettlementSchema), createSettlement);
router.put("/:id/confirm", confirmSettlement);
router.get("/group/:groupId", getSettlementHistory);
router.get("/group/:groupId/optimized", getOptimizedSettlements);
router.get("/group/:groupId/report", getSettlementReport);

module.exports = router;
