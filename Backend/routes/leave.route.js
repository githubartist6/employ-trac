const express = require('express');
const router = express.Router();
const leaveController = require('../controllers/leave.controller');
const { authenticateToken, adminOnly, adminOrSelf } = require('../middleware/auth.middleware');


// Submit a new leave
router.post('/submit', authenticateToken, leaveController.submitLeave);

// Get all leaves
router.get('/', authenticateToken, leaveController.getAllLeaves);

// Get leave balance for current employee
router.get('/balance', authenticateToken, leaveController.getLeaveBalance);

// Get leave balance for specific employee (admin)
router.get('/balance/:employeeId', authenticateToken, adminOnly, leaveController.getLeaveBalanceForEmployee);

// Get recent leaves for current employee
router.get('/recent', authenticateToken, leaveController.getRecentLeavesForCurrentUser);

// Get recent leaves for specific employee
router.get('/recent/:employeeId', authenticateToken, leaveController.getRecentLeaves);

// Get all leaves for a specific employee (admin only)
router.get('/all/:employeeId', authenticateToken, adminOnly, leaveController.getLeavesByEmployee);

// Get leave by ID
router.get('/:id', leaveController.getLeaveById);

// Update leave
router.put('/:id', leaveController.updateLeave);

// Delete leave
router.delete('/:id', leaveController.deleteLeave);

// Approve leave
router.put('/:id/approve', leaveController.approveLeave);

// Reject leave
router.put('/:id/reject', leaveController.rejectLeave);

// Appoint leave balances annually for an employee (Admin only)
router.put('/appoint/:employeeId', authenticateToken, adminOnly, leaveController.appointLeaveBalances);

module.exports = router;
