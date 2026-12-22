const adminModel = require("../models/admin.model");
const employeeModel = require("../models/employee.model");
const attendanceModel = require("../models/attendance.model");
const leaveModel = require("../models/leave.model");
const reimburseService = require("../services/reimburse.service");

module.exports.createAdmin = async ({
  name,
  email,
  password,
  role,
  company,
}) => {
  if (!name || !email || !password || !role || !company) {
    throw new Error("Please provide all the required fields");
  }
  const admin = adminModel({
    name,
    email,
    password,
    role,
    company,
  });
  return await admin.save();
};

module.exports.getAdminProfile = async (adminId) => {
  const admin = await adminModel.findById(adminId);
  if (!admin) {
    throw new Error("Admin not found");
  }
  return admin;
};

// Return overview counts: total employees, present today, on leave today, late arrivals today
module.exports.getEmployeeOverview = async () => {
  // define today's range
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  // total employees
  const totalEmployees = await employeeModel.countDocuments({});

  // present today (on-time present)
  const presentToday = await attendanceModel.countDocuments({
    date: { $gte: startOfDay, $lte: endOfDay },
    status: "present",
  });

  // late arrivals today
  const lateArrivals = await attendanceModel.countDocuments({
    date: { $gte: startOfDay, $lte: endOfDay },
    status: "late",
  });

  // on leave today (approved leaves where today is within startDate and endDate)
  const onLeave = await leaveModel.countDocuments({
    status: "approved",
    startDate: { $lte: endOfDay },
    endDate: { $gte: startOfDay },
  });

  return {
    totalEmployees,
    presentToday,
    onLeave,
    lateArrivals,
  };
};

module.exports.getPendingLeaveRequests = async () => {
  const pendingLeaves = await leaveModel
    .find({ status: "pending" })
    .populate("employee");
  return pendingLeaves;
};

module.exports.getAllLeaveRequests = async () => {
  const allLeaves = await leaveModel
    .find({})
    .populate("employee")
    .sort({ createdAt: -1 });
  return allLeaves;
};

module.exports.getRecentLeaves = async () => {
  const recentLeaves = await leaveModel
    .find({})
    .populate("employee")
    .sort({ createdAt: -1 })
    .limit(10);
  return recentLeaves;
};

module.exports.getRecentReimbursements = async () => {
  const reimburseModel = require("../models/reimburse.model");
  const recentReimbursements = await reimburseModel
    .find({})
    .populate("employee")
    .sort({ createdAt: -1 })
    .limit(10);
  return recentReimbursements;
};

module.exports.getAllReimburses = async () => {
  const reimburseModel = require("../models/reimburse.model");
  const allReimbursements = await reimburseModel
    .find({}) 
    .populate("employee")
    .sort({ createdAt: -1 });
  return allReimbursements;
};

module.exports.getRecentAttendance = async () => {
  const recentAttendance = await attendanceModel
    .find({})
    .populate("employee")
    .sort({ createdAt: -1 })
    .limit(10);
  return recentAttendance;
};

module.exports.getAllAttendance = async (startDate, endDate) => {
  let query = {};
  if (startDate && endDate) {
    query.date = { $gte: new Date(startDate), $lte: new Date(endDate) };
  }
  const allAttendance = await attendanceModel
    .find(query)
    .populate("employee")
    .sort({ createdAt: -1 });
  return allAttendance;
};

module.exports.getPendingLeavesCount = async () => {
  const pendingLeavesCount = await leaveModel.countDocuments({ status: "pending" });
  return { pendingLeaves: pendingLeavesCount };
};

module.exports.getAllAdmins = async () => {
  const admins = await adminModel.find({});
  return admins;
};
