const express = require('express');
const router = express.Router();
const attendanceController = require('../controllers/attendance.controller');
const { authenticateToken } = require('../middleware/auth.middleware');

// All routes require authentication
router.use(authenticateToken);

// Employee routes
// Check-in
router.post('/checkin', attendanceController.checkIn);

// Check-out
router.put('/checkout', attendanceController.checkOut);

// Get today's attendance for current employee
router.get('/today', attendanceController.getTodayAttendance);

// Get attendance records for current employee
router.get('/my', attendanceController.getMyAttendance);


// Get attendance records for a specific employee (admin)
router.get('/employee/:employeeId', attendanceController.getAttendanceByEmployee);

// Get attendance by ID
router.get('/:id', attendanceController.getAttendanceById);

// Admin routes (assuming admin role check)
// Get all attendance records
router.get('/', attendanceController.getAllAttendance);

// Update attendance record
router.put('/:id', attendanceController.updateAttendance);

// Delete attendance record
router.delete('/:id', attendanceController.deleteAttendance);

module.exports = router;
