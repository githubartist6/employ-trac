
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

// Own leave balance
router.get(
    "/balance",
    authenticateToken,
    leaveController.getLeaveBalance
);

// Admin or employee (self): specific employee balance
router.get(
    "/balance/:employeeId",
    authenticateToken,
    adminOrSelf,
    leaveController.getLeaveBalanceForEmployee
);

// Current employee's recent leaves
router.get(
    "/recent",
    authenticateToken,
    leaveController.getRecentLeavesForCurrentUser
);

// Admin or employee (self): recent leaves
router.get(
    "/recent/:employeeId",
    authenticateToken,
    adminOrSelf,
    leaveController.getRecentLeaves
);

// Admin or employee (self): all leaves
router.get(
    "/all/:employeeId",
    authenticateToken,
    adminOrSelf,
    leaveController.getLeavesByEmployee
);

// View particular leave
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

// Admin appoints annual leave balance
router.put(
    "/appoint/:employeeId",
    authenticateToken,
    adminOnly,
    leaveController.appointLeaveBalances
);

module.exports = router;
