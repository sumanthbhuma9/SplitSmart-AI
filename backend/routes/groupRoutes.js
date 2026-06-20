// routes/groupRoutes.js
// Group management routes with validation

const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { createGroupSchema, addMemberSchema } = require("../validators/groupValidator");
const {
  createGroup,
  addMember,
  getGroup,
  getMyGroups,
  deleteGroup,
} = require("../controllers/groupController");

router.use(protect); // All group routes are protected

router.post("/", validate(createGroupSchema), createGroup);
router.get("/", getMyGroups);
router.get("/:groupId", getGroup);
router.post("/:groupId/add-member", validate(addMemberSchema), addMember);
router.delete("/:groupId", deleteGroup);

module.exports = router;
