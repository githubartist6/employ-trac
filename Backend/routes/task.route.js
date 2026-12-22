const express = require('express');
const router = express.Router();
const taskController = require('../controllers/task.controller');
const { authenticateToken, adminOnly } = require('../middleware/auth.middleware');

// All routes require authentication
router.use(authenticateToken);

// Employee routes
// Create a new task
router.post('/', taskController.createTask);

// Get tasks assigned to current employee
router.get('/my', taskController.getMyTasks);

// Get tasks created by current employee
router.get('/created', taskController.getTasksCreatedByMe);

// Get task by ID
router.get('/:id', taskController.getTaskById);

// Update task
router.put('/:id', taskController.updateTask);

// Delete task
router.delete('/:id', taskController.deleteTask);

// Get tasks by status
router.get('/status/:status', taskController.getTasksByStatus);

// Get tasks by employee ID (for admin viewing employee tasks)
router.get('/employee/:employeeId', adminOnly, taskController.getTasksByEmployeeId);

// Comment routes
// Add a comment to a task
router.post('/:id/comments', taskController.addComment);

// Get comments for a task
router.get('/:id/comments', taskController.getComments);

// Admin routes
// Get all tasks
router.get('/', adminOnly, taskController.getAllTasks);

module.exports = router;
