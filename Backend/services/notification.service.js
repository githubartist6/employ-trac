const nodemailer = require("nodemailer");
const { Expo } = require("expo-server-sdk");
const Notification = require("../models/notification.model");

// Email transporter
const transporter = nodemailer.createTransport({
  service: "gmail", // or your email service
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Expo push notification client
const expo = new Expo();

// Send email notification
const sendEmail = async (to, subject, text, html) => {
  try {
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to,
      subject,
      text,
      html,
    };

    await transporter.sendMail(mailOptions);
    console.log("Email sent successfully");
  } catch (error) {
    console.error("Error sending email:", error);
    if (error.code === "EAUTH") {
      console.error(
        "Gmail authentication failed. If using Gmail with 2FA, use an App Password instead of your regular password."
      );
      console.error(
        "Generate App Password: https://support.google.com/accounts/answer/185833"
      );
    }
    throw error;
  }
};

// Send push notification
const sendPushNotification = async (pushToken, title, body, data = {}) => {
  try {
    if (!Expo.isExpoPushToken(pushToken)) {
      console.error(`Push token ${pushToken} is not a valid Expo push token`);
      return;
    }

    const message = {
      to: pushToken,
      sound: "default",
      title,
      body,
      data,
    };

    const ticket = await expo.sendPushNotificationsAsync([message]);
    console.log("Push notification sent:", ticket);
  } catch (error) {
    console.error("Error sending push notification:", error);
    throw error;
  }
};

// Send real-time notification via Socket.IO
const sendRealTimeNotification = (userId, event, data) => {
  if (global.io) {
    global.io.to(userId).emit(event, data);
  }
};

// Create and send notification
const createNotification = async (
  userId,
  type,
  title,
  message,
  metadata = {}
) => {
  try {
    const notification = new Notification({
      userId,
      type,
      title,
      message,
      metadata,
    });

    await notification.save();

    // Send real-time notification
    sendRealTimeNotification(userId, "notification", {
      id: notification._id,
      type,
      title,
      message,
      createdAt: notification.createdAt,
    });

    return notification;
  } catch (error) {
    console.error("Error creating notification:", error);
    throw error;
  }
};

// Send security alert
const sendSecurityAlert = async (userId, alertType, details) => {
  const title = "Security Alert";
  const message = `Security alert: ${alertType}. ${details}`;

  await createNotification(userId, "security_alert", title, message, {
    alertType,
    details,
  });

  // Send email if configured
  // Assuming user has email preferences, but for now, send to admin
  if (process.env.ADMIN_EMAIL) {
    await sendEmail(
      process.env.ADMIN_EMAIL,
      title,
      message,
      `<h3>${title}</h3><p>${message}</p>`
    );
  }
};

module.exports = {
  sendEmail,
  sendPushNotification,
  sendRealTimeNotification,
  createNotification,
  sendSecurityAlert,
};
