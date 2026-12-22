const adminModel = require("../models/admin.model");
const adminService = require("../services/admin.service");
const reimburseService = require("../services/reimburse.service");
const { sendEmail } = require("../services/notification.service");
const { validationResult } = require("express-validator");
const jwt = require("jsonwebtoken");

// Register Admin
module.exports.registerAdmin = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { email, password, name, role, company } = req.body;

  const isAdminAlreadyExist = await adminModel.findOne({ email: email });
  if (isAdminAlreadyExist) {
    return res.status(400).json({ message: "Admin already exist" });
  }

  const hashedPassword = await adminModel.hashPassword(password);

  const admin = await adminService.createAdmin({
    email,
    password: hashedPassword,
    name,
    role,
    company,
  });

  const token = admin.getSignedJwtToken();
  res.status(201).json({ admin, token });
};

// Login Admin
module.exports.loginAdmin = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { email, password } = req.body;
  console.log(req.body);

  const admin = await adminModel.findOne({ email: email }).select("+password");
  if (!admin) {
    return res.status(400).json({ message: "User not found" });
  }

  const isMatch = await admin.comparePassword(password);
  if (!isMatch) {
    return res.status(400).json({ message: "Invalid credentials" });
  }

  const token = admin.getSignedJwtToken();
  res.status(200).json({ admin, token });
};

// Forgot Password - Send OTP
module.exports.forgotPassword = async (req, res) => {
  const { email } = req.body;

  const admin = await adminModel.findOne({ email });
  if (!admin) {
    return res.status(404).json({ message: "Admin not found" });
  }

  // Generate 4-digit OTP
  const otp = Math.floor(1000 + Math.random() * 9000).toString();

  // Set OTP and expiry (10 minutes)
  admin.otp = otp;
  admin.otpExpiry = new Date(Date.now() + 10 * 60 * 1000);
  await admin.save();

  // Send OTP via email
  try {
    await sendEmail(
      email,
      "Password Reset OTP",
      `Your OTP for password reset is: ${otp}. It will expire in 10 minutes.`,
      `<p>Your OTP for password reset is: <strong>${otp}</strong></p><p>It will expire in 10 minutes.</p>`
    );
  } catch (error) {
    console.error("Error sending OTP email:", error);
    return res.status(500).json({ message: "Failed to send OTP email" });
  }

  res.status(200).json({ message: "OTP sent to your email" });
};

// Verify OTP
module.exports.verifyOtp = async (req, res) => {
  const { email, otp } = req.body;

  const admin = await adminModel.findOne({ email });
  if (!admin) {
    return res.status(404).json({ message: "Admin not found" });
  }

  if (!admin.otp || admin.otp !== otp) {
    return res.status(400).json({ message: "Invalid OTP" });
  }

  if (admin.otpExpiry < new Date()) {
    return res.status(400).json({ message: "OTP expired" });
  }

  // Clear OTP after verification
  admin.otp = undefined;
  admin.otpExpiry = undefined;
  await admin.save();

  res.status(200).json({ message: "OTP verified successfully" });
};

// Change Password
module.exports.changePassword = async (req, res) => {
  const { email, newPassword } = req.body;

  const admin = await adminModel.findOne({ email });
  if (!admin) {
    return res.status(404).json({ message: "Admin not found" });
  }

  // Hash new password
  const hashedPassword = await adminModel.hashPassword(newPassword);
  admin.password = hashedPassword;
  await admin.save();

  res.status(200).json({ message: "Password changed successfully" });
};

// Employee overview endpoint
module.exports.getEmployeeOverview = async (req, res) => {
  try {
    const overview = await adminService.getEmployeeOverview();
    return res.status(200).json({ success: true, data: overview });
  } catch (error) {
    console.error("Error fetching employee overview:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch overview" });
  }
};

// Get pending leave requests
module.exports.getPendingLeaveRequests = async (req, res) => {
  try {
    const pendingLeaves = await adminService.getPendingLeaveRequests();
    return res.status(200).json({ success: true, data: pendingLeaves });
  } catch (error) {
    console.error("Error fetching pending leave requests:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch pending leave requests" });
  }
};

// Get all leave requests
module.exports.getAllLeaveRequests = async (req, res) => {
  try {
    const allLeaves = await adminService.getAllLeaveRequests();
    return res.status(200).json({ success: true, data: allLeaves });
  } catch (error) {
    console.error("Error fetching all leave requests:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch all leave requests" });
  }
};

// Get recent leave requests
module.exports.getRecentLeaves = async (req, res) => {
  try {
    const recentLeaves = await adminService.getRecentLeaves();
    return res.status(200).json({ success: true, data: recentLeaves });
  } catch (error) {
    console.error("Error fetching recent leave requests:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch recent leave requests" });
  }
};

// Get recent reimbursements
module.exports.getRecentReimbursements = async (req, res) => {
  try {
    const recentReimbursements = await reimburseService.getRecentReimbursements();
    return res.status(200).json({ success: true, data: recentReimbursements });
  } catch (error) {
    console.error("Error fetching recent reimbursements:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch recent reimbursements" });
  }
};

// Get all reimbursements
module.exports.getAllReimbursements = async (req, res) => {
  try {
    const allReimbursements = await reimburseService.getAllReimburses();
    return res.status(200).json({ success: true, data: allReimbursements });
  } catch (error) {
    console.error("Error fetching all reimbursements:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch all reimbursements" });
  }
};

module.exports.getRecentAttendance = async (req, res) => {
  try {
    const recentAttendance = await adminService.getRecentAttendance();
    return res.status(200).json({ success: true, data: recentAttendance });
  } catch (error) {
    console.error("Error fetching recent attendance records:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch recent attendance records" });
  }
};

module.exports.getAllAttendance = async (req, res) => {
  try {
    const allAttendance = await adminService.getAllAttendance();
    return res.status(200).json({ success: true, data: allAttendance });
  } catch (error) {
    console.error("Error fetching all attendance records:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch all attendance records" });
  }
};

module.exports.getPendingLeavesCount = async (req, res) => {
  try {
    const pendingLeavesCount = await adminService.getPendingLeavesCount();
    return res.status(200).json({ success: true, data: pendingLeavesCount });
  } catch (error) {
    console.error("Error fetching pending leaves count:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch pending leaves count" });
  }
};

module.exports.getProfile = async (req, res) => {
  try {
    const adminId = req.user.id;
    const admin = await adminService.getAdminProfile(adminId);
    return res.status(200).json({ success: true, data: admin });
  } catch (error) {
    console.error("Error fetching admin profile:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch admin profile" });
  }
};
