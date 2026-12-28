const Notification = require('../models/notification.model');
const Employee = require('../models/employee.model'); // Ensure Employee model is registered
const notificationService = require('../services/notification.service');

// Get notifications for a user
const getNotifications = async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const notifications = await Notification.find({})
  .populate('userId', 'name email')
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

// Bulk Notification  

const mongoose = require('mongoose');

const sendBulkNotification = async (req, res) => {
  try {
    const { employeeIds, title, message } = req.body;

    if (!Array.isArray(employeeIds) || employeeIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please select at least one employee',
      });
    }

    if (!title?.trim() || !message?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Title and message are required',
      });
    }

    const uniqueIds = [...new Set(employeeIds)];

    const invalidIds = uniqueIds.filter(
      (id) => !mongoose.Types.ObjectId.isValid(id)
    );

    if (invalidIds.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid employee ID found',
      });
    }

    const employees = await Employee.find({
      _id: { $in: uniqueIds },
    }).select('_id');

    if (employees.length !== uniqueIds.length) {
      return res.status(404).json({
        success: false,
        message: 'One or more employees were not found',
      });
    }

    const notifications = employees.map((employee) => ({
      userId: employee._id,
      type: 'general',
      title: title.trim(),
      message: message.trim(),
      metadata: {
        source: 'admin',
      },
      isRead: false,
    }));

    const savedNotifications = await Notification.insertMany(notifications);

    return res.status(201).json({
      success: true,
      message: 'Notifications sent successfully',
      sentCount: savedNotifications.length,
    });
  } catch (error) {
    console.error('Bulk notification error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to send notifications',
    });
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
  getAdminNotifications,
  sendBulkNotification,
};
