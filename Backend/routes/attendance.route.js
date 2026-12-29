const express = require('express');
const router = express.Router();

const attendanceController = require('../controllers/attendance.controller');

const {
  authenticateToken,
  adminOnly
} = require('../middleware/auth.middleware');

// All routes require authentication
router.use(authenticateToken);

// Employee routes
router.post('/checkin', attendanceController.checkIn);

router.put('/checkout', attendanceController.checkOut);

// Background location update
router.post('/location-update', attendanceController.updateLocation);

// Get today's attendance
router.get('/today', attendanceController.getTodayAttendance);

// Get current employee attendance
router.get('/my', attendanceController.getMyAttendance);

// Admin routes
router.get(
  '/employee/:employeeId',
  adminOnly,
  attendanceController.getAttendanceByEmployee
);

// Get all attendance records
router.get(
  '/',
  adminOnly,
  attendanceController.getAllAttendance
);

// Update attendance
router.put(
  '/:id',
  adminOnly,
  attendanceController.updateAttendance
);

// Delete attendance
router.delete(
  '/:id',
  adminOnly,
  attendanceController.deleteAttendance
);

// Get attendance by ID
router.get('/:id', attendanceController.getAttendanceById);

module.exports = router;