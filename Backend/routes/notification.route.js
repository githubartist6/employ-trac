
const express = require('express');
const router = express.Router();

const notificationController = require('../controllers/notification.controller');

const {
  authenticateToken,
  adminOnly,
} = require('../middleware/auth.middleware');

// Admin: Get all notifications
router.get(
  '/admin',
  authenticateToken,
  adminOnly,
  notificationController.getAdminNotifications
);

// Employee: Get own notifications (ownership checked in controller)
router.get(
  '/user/:userId',
  authenticateToken,
  notificationController.getNotifications
);

// Get single notification (ownership checked in controller)
router.get(
  '/:notificationId',
  authenticateToken,
  notificationController.getNotification
);

// Mark as read (ownership checked in controller)
router.put(
  '/:notificationId/read',
  authenticateToken,
  notificationController.markAsRead
);

// Delete notification (ownership checked in controller)
router.delete(
  '/:notificationId',
  authenticateToken,
  notificationController.deleteNotification
);

// Admin: Send bulk notification
router.post(
  '/admin/send',
  authenticateToken,
  adminOnly,
  notificationController.sendBulkNotification
);

// Admin: Send test notification
router.post(
  '/test',
  authenticateToken,
  adminOnly,
  notificationController.sendTestNotification
);

module.exports = router;
