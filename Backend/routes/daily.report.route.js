const express = require('express');
const router = express.Router();
const dailyReportController = require('../controllers/daily.report.controller');
const { authenticateToken, adminOnly } = require('../middleware/auth.middleware');

// All routes require authentication
router.use(authenticateToken);

// Employee routes
// Submit daily report
router.post('/submit', dailyReportController.submitDailyReport);

// Get daily reports for current employee
router.get('/my', dailyReportController.getMyDailyReports);

// Get daily reports for a specific employee (admin)
router.get('/employee/:employeeId', dailyReportController.getDailyReportsByEmployee);

// Get daily report by ID
router.get('/:id', dailyReportController.getDailyReportById);

// Update daily report
router.put('/:id', dailyReportController.updateDailyReport);

// Delete daily report
router.delete('/:id', dailyReportController.deleteDailyReport);

// Admin routes
// Get all daily reports
router.get('/', adminOnly, dailyReportController.getAllDailyReports);

module.exports = router;
