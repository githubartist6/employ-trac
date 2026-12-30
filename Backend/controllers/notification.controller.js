const mongoose = require('mongoose');
const Notification = require('../models/notification.model');
const Employee = require('../models/employee.model');
const notificationService = require('../services/notification.service');

// Helper: logged-in user ID
const getCurrentUserId = (req) => req.user?.id || req.user?._id;

// Helper: validate & return current user ID or null
const requireValidUserId = (req, res) => {
  const currentUserId = getCurrentUserId(req);
  if (!currentUserId || !mongoose.Types.ObjectId.isValid(currentUserId)) {
    res.status(401).json({ success: false, message: 'Invalid user context' });
    return null;
  }
  return currentUserId;
};

// Helper: check per-user read status
const isReadByUser = (notification, userId) => {
  if (Array.isArray(notification.readBy) && userId) {
    if (notification.readBy.some((id) => id.toString() === userId.toString())) {
      return true;
    }
  }
  return false;
};

// Check whether logged-in user owns the notification or is admin
const canAccessNotification = (req, notification) => {
  const isAdmin =
    req.user.role === 'admin' ||
    req.user.role === 'superadmin';

  const ownerId = notification.userId?._id || notification.userId;

  return isAdmin || ownerId?.toString() === getCurrentUserId(req)?.toString();
};

// Get notifications for a specific user (Employee)
const getNotifications = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID',
      });
    }

    const currentUserId = requireValidUserId(req, res);
    if (!currentUserId) return;

    const isAdmin =
      req.user.role === 'admin' ||
      req.user.role === 'superadmin';

    if (!isAdmin && userId.toString() !== currentUserId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only access your own notifications',
      });
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

    // Only hide for the requesting user
    const filter = {
      userId,
      hiddenBy: { $ne: currentUserId },
    };

    const notifications = await Notification.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip((page - 1) * limit);

    const count = await Notification.countDocuments(filter);

    return res.status(200).json({
      success: true,
      notifications,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      totalNotifications: count,
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};

// Send bulk notification (Admin only)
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
      metadata: { source: 'admin' },
      isRead: false,
      readBy: [],
      hiddenBy: [],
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

// Mark notification as read (per-user for admins, global+per-user for owner employee)
const markAsRead = async (req, res) => {
  try {
    const { notificationId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(notificationId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid notification ID',
      });
    }

    const currentUserId = requireValidUserId(req, res);
    if (!currentUserId) return;

    const notification = await Notification.findById(notificationId);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }

    if (!canAccessNotification(req, notification)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
      });
    }

    const isAdmin =
      req.user.role === 'admin' ||
      req.user.role === 'superadmin';

    const update = {
      $addToSet: { readBy: currentUserId },
    };

    // Only flip legacy isRead if non-admin owner marks it read
    if (!isAdmin) {
      update.$set = { isRead: true };
    }

    const updated = await Notification.findByIdAndUpdate(
      notificationId,
      update,
      { new: true }
    );

    const obj = updated.toObject();
    obj.isRead = isAdmin ? true : obj.isRead;

    return res.status(200).json(obj);
  } catch (error) {
    console.error('Error marking notification as read:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};

// Hide notification per-user (DO NOT delete from DB)
const deleteNotification = async (req, res) => {
  try {
    const { notificationId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(notificationId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid notification ID',
      });
    }

    const currentUserId = requireValidUserId(req, res);
    if (!currentUserId) return;

    const notification = await Notification.findById(notificationId);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }

    if (!canAccessNotification(req, notification)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
      });
    }

    await Notification.findByIdAndUpdate(notificationId, {
      $addToSet: { hiddenBy: currentUserId },
    });

    return res.status(200).json({
      success: true,
      message: 'Notification hidden successfully',
    });
  } catch (error) {
    console.error('Error hiding notification:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};

// Get single notification
const getNotification = async (req, res) => {
  try {
    const { notificationId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(notificationId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid notification ID',
      });
    }

    const currentUserId = requireValidUserId(req, res);
    if (!currentUserId) return;

    const notification = await Notification.findById(notificationId)
      .populate('userId', 'name email');

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }

    if (!canAccessNotification(req, notification)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
      });
    }

    const isAdmin =
      req.user.role === 'admin' ||
      req.user.role === 'superadmin';

    const obj = notification.toObject();
    if (isAdmin) {
      obj.isRead = isReadByUser(notification, currentUserId);
    }

    return res.status(200).json(obj);
  } catch (error) {
    console.error('Error fetching notification:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};

// Send test notification (Admin only)
const sendTestNotification = async (req, res) => {
  try {
    const { userId, type, title, message } = req.body;

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid user ID is required',
      });
    }

    const notification = await notificationService.createNotification(
      userId,
      type,
      title,
      message
    );

    return res.status(201).json(notification);
  } catch (error) {
    console.error('Error sending test notification:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};

// Get all notifications for admin (excludes attendance check-in/out & user-hidden)
const getAdminNotifications = async (req, res) => {
  try {
    const currentUserId = requireValidUserId(req, res);
    if (!currentUserId) return;

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

    const filter = {
      hiddenBy: { $ne: currentUserId },
      type: { $ne: 'attendance' },
    };

    const rawNotifications = await Notification.find(filter)
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip((page - 1) * limit);

    const notifications = rawNotifications.map((n) => {
      const obj = n.toObject();
      obj.isRead = isReadByUser(n, currentUserId);
      return obj;
    });

    const count = await Notification.countDocuments(filter);

    return res.status(200).json({
      success: true,
      notifications,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      totalNotifications: count,
    });
  } catch (error) {
    console.error('Error fetching admin notifications:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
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