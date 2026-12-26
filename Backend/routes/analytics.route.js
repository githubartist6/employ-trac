const express = require("express");
const router = express.Router();

const analyticsController = require("../controllers/analytics.controller");
const { authenticateToken } = require("../middleware/auth.middleware");

router.get(
  "/attendance-trends",
  authenticateToken,
  analyticsController.getAttendanceTrends
);

router.get(
  "/leave-utilization",
  authenticateToken,
  analyticsController.getLeaveUtilization
);

router.get(
  "/expense-distribution",
  authenticateToken,
  analyticsController.getExpenseDistribution
);

router.get(
  "/task-metrics",
  authenticateToken,
  analyticsController.getTaskMetrics
);

router.get(
  "/key-metrics",
  authenticateToken,
  analyticsController.getKeyMetrics
);

router.get(
  "/recent-reports",
  authenticateToken,
  analyticsController.getRecentReports
);

router.post(
  "/export-report",
  authenticateToken,
  analyticsController.exportReport
);

module.exports = router;