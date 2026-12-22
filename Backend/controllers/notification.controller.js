const Notification = require('../models/notification.model');
const Employee = require('../models/employee.model'); // Ensure Employee model is registered
const notificationService = require('../services/notification.service');

// Get notifications for a user
const getNotifications = async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const notifications = await Notification.find({ userId })
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const count = await Notification.countDocuments({ userId });

    res.status(200).json({
      notifications,
      totalPages: Math.ceil(count / limit),
      currentPage: page
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Mark notification as read
const markAsRead = async (req, res) => {
  try {
    const { notificationId } = req.params;

    const notification = await Notification.findByIdAndUpdate(
      notificationId,
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.status(200).json(notification);
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Delete notification
const deleteNotification = async (req, res) => {
  try {
    const { notificationId } = req.params;

    const notification = await Notification.findByIdAndDelete(notificationId);

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.status(200).json({ message: 'Notification deleted successfully' });
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Get single notification
const getNotification = async (req, res) => {
  try {
    const { notificationId } = req.params;

    const notification = await Notification.findById(notificationId).populate('userId', 'name email');

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.status(200).json(notification);
  } catch (error) {
    console.error('Error fetching notification:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Send test notification
const sendTestNotification = async (req, res) => {
  try {
    const { userId, type, title, message } = req.body;

    const notification = await notificationService.createNotification(userId, type, title, message);

    res.status(201).json(notification);
  } catch (error) {
    console.error('Error sending test notification:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Get all notifications for admin
const getAdminNotifications = async (req, res) => {
  try {
    console.log('getAdminNotifications called');
    const { page = 1, limit = 10 } = req.query;
    console.log('Query params:', { page, limit });

    console.log('Attempting to find notifications...');
    const notifications = await Notification.find({})
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    console.log('Found notifications without populate:', notifications.length);

    const count = await Notification.countDocuments({});
    console.log('Total count:', count);

    res.status(200).json({
      notifications,
      totalPages: Math.ceil(count / limit),
      currentPage: page
    });
  } catch (error) {
    console.error('Error fetching admin notifications:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};

module.exports = {
  getNotifications,
  getNotification,
  markAsRead,
  deleteNotification,
  sendTestNotification,
  getAdminNotifications
};
