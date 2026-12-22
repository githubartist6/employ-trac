const express = require('express');
const router = express.Router();
const employeeController = require('../controllers/employee.controller');
const { authenticateToken } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');


// Login employee (no auth required)
router.post('/login', employeeController.loginEmployee);

// Protected routes
// Create a new employee
router.post('/', authenticateToken, employeeController.createEmployee);

// Get all employees
router.get('/', authenticateToken, employeeController.getAllEmployees);

// Get employee dashboard data
router.get('/dashboard', authenticateToken, employeeController.getEmployeeDashboard);

// Get employee profile
router.get('/profile', authenticateToken, employeeController.getEmployeeProfile);


// Get employee by ID
router.get('/:id', authenticateToken, employeeController.getEmployeeById);

// Update employee
router.put('/:id', authenticateToken, upload.single('profilePicture'), employeeController.updateEmployee);

// Delete employee
router.delete('/:id', authenticateToken, employeeController.deleteEmployee);

module.exports = router;
