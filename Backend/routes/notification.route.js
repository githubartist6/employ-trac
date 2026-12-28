const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notification.controller');
const { authenticateToken, adminOnly } = require('../middleware/auth.middleware');

// Get all notifications for admin
router.get('/admin', authenticateToken, adminOnly, notificationController.getAdminNotifications);

// Get notifications for a user
router.get('/user/:userId', notificationController.getNotifications);

// Get single notification
router.get('/:notificationId', notificationController.getNotification);

// Mark notification as read
router.put('/:notificationId/read', notificationController.markAsRead);

// Delete notification
router.delete('/:notificationId', notificationController.deleteNotification);

// Admin Bulk Notificatoion 
router.post(
  '/admin/send',
  authenticateToken,
  adminOnly,
  notificationController.sendBulkNotification
);

// Send test notification
router.post('/test', notificationController.sendTestNotification);

module.exports = router;
