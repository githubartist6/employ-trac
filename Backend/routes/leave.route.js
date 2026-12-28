const express = require("express");
const router = express.Router();

const leaveController = require("../controllers/leave.controller");

const {
    authenticateToken,
    adminOnly,
    adminOrSelf,
} = require("../middleware/auth.middleware");

// Employee leave submission
router.post(
    "/submit",
    authenticateToken,
    leaveController.submitLeave
);

// Logged-in employee's own leaves
router.get(
    "/",
    authenticateToken,
    leaveController.getAllLeaves
);

// Employee's own balance
router.get(
    "/balance",
    authenticateToken,
    leaveController.getLeaveBalance
);

// Admin: specific employee balance
router.get(
    "/balance/:employeeId",
    authenticateToken,
    adminOnly,
    leaveController.getLeaveBalanceForEmployee
);

// Current employee's recent leaves
router.get(
    "/recent",
    authenticateToken,
    leaveController.getRecentLeavesForCurrentUser
);

// Admin: specific employee recent leaves
router.get(
    "/recent/:employeeId",
    authenticateToken,
    adminOnly,
    leaveController.getRecentLeaves
);

// Admin: specific employee's all leaves
router.get(
    "/all/:employeeId",
    authenticateToken,
    adminOnly,
    leaveController.getLeavesByEmployee
);

// View a particular leave (admin or its owner)
router.get(
    "/:id",
    authenticateToken,
    leaveController.getLeaveById
);

// Admin-only leave management
router.put(
    "/:id/approve",
    authenticateToken,
    adminOnly,
    leaveController.approveLeave
);

router.put(
    "/:id/reject",
    authenticateToken,
    adminOnly,
    leaveController.rejectLeave
);

router.put(
    "/:id",
    authenticateToken,
    adminOnly,
    leaveController.updateLeave
);

router.delete(
    "/:id",
    authenticateToken,
    adminOnly,
    leaveController.deleteLeave
);

// Admin: appoint annual leave balance
router.put(
    "/appoint/:employeeId",
    authenticateToken,
    adminOnly,
    leaveController.appointLeaveBalances
);

module.exports = router;