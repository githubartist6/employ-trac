const express = require("express");
const router = express.Router();
const reimburseController = require("../controllers/reimburse.controller");
const { authenticateToken } = require("../middleware/auth.middleware");
const upload = require("../middleware/upload.middleware");

// Submit a new reimburse
router.post(
  "/submit",
  authenticateToken,
  upload.single("travelReceipt"),
  reimburseController.submitReimburse
);

// Get all reimburses
router.get("/", authenticateToken, reimburseController.getAllReimburses);

// Get my reimburses
router.get("/my", authenticateToken, reimburseController.getMyReimburses);
// Get reimburses for a specific employee (admin)
router.get("/employee/:employeeId", authenticateToken, reimburseController.getReimbursesByEmployee);

// Get reimburse by ID
router.get("/:id", reimburseController.getReimburseById);

// Update reimburse
router.put("/:id", reimburseController.updateReimburse);

// Delete reimburse
router.delete("/:id", reimburseController.deleteReimburse);

// Approve reimburse
router.put("/:id/approve", authenticateToken, reimburseController.approveReimburse);

// Reject reimburse
router.put("/:id/reject", authenticateToken, reimburseController.rejectReimburse);

module.exports = router;
