const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const { authenticateToken } = require('../middleware/auth.middleware');

// Admin login route
router.post('/login', adminController.loginAdmin);

// Admin register route
router.post('/register', adminController.registerAdmin);

// Admin forgot password route
router.post('/forgot-password', adminController.forgotPassword);

// Admin verify OTP route
router.post('/verify-otp', adminController.verifyOtp);

// Admin change password route
router.post('/change-password', adminController.changePassword);

// Employee overview (total, present, on leave, late)
router.get('/overview',  adminController.getEmployeeOverview);

// Get pending leave requests
router.get('/pending-leaves', authenticateToken, adminController.getPendingLeaveRequests);

// Get all leave requests
router.get('/all-leaves',  adminController.getAllLeaveRequests);

// Get recent leave requests
router.get('/recent-leaves',  adminController.getRecentLeaves);

// Get recent reimbursements
router.get('/recent-reimbursements',  adminController.getRecentReimbursements);

// Get all reimbursements
router.get('/all-reimbursements',  adminController.getAllReimbursements);

// Get recent attendance records
router.get('/recent-attendance',  adminController.getRecentAttendance);

// Get all attendance records
router.get('/all-attendance',  adminController.getAllAttendance);

// Get admin profile
router.get('/profile', authenticateToken, adminController.getProfile);

// Get pending leaves count
router.get('/pending-leaves-count',  adminController.getPendingLeavesCount);

module.exports = router;
