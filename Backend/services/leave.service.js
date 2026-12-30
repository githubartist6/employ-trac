const leaveModel = require("../models/leave.model");
const notificationService = require("./notification.service");
const adminService = require("./admin.service");
const employeeModel = require("../models/employee.model");

const normalizeStartOfDay = (value) => {
  const d = new Date(value);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
};

const calculateInclusiveDays = (startDate, endDate) => {
  const start = normalizeStartOfDay(startDate).getTime();
  const end = normalizeStartOfDay(endDate).getTime();
  return Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1);
};

const getUsageIncrementField = (leaveType, multiplier = 1) => {
  if (leaveType === "CL-CasualLeave") {
    return {
      casualLeaveUsed: multiplier,
      totalUsed: multiplier,
    };
  }
  if (leaveType === "SL-SickLeave") {
    return {
      sickLeaveUsed: multiplier,
      totalUsed: multiplier,
    };
  }
  if (leaveType === "EL-EarnedLeave") {
    return {
      earnedLeaveUsed: multiplier,
      totalUsed: multiplier,
    };
  }
  return null;
};

module.exports.submitLeave = async ({
  employeeId,
  startDate,
  endDate,
  leaveType,
  reason,
}) => {
  if (!employeeId || !startDate || !endDate || !leaveType || !reason) {
    throw new Error("Missing required fields");
  }

  const reqStart = normalizeStartOfDay(startDate);
  const reqEnd = normalizeStartOfDay(endDate);

  if (Number.isNaN(reqStart.getTime()) || Number.isNaN(reqEnd.getTime())) {
    throw new Error("Invalid start or end date");
  }

  if (reqEnd < reqStart) {
    throw new Error("End date cannot be before start date");
  }

  // Block overlapping pending or approved leaves; rejected dates remain selectable
  const conflict = await leaveModel.findOne({
    employee: employeeId,
    status: { $in: ["pending", "approved"] },
    startDate: { $lte: reqEnd },
    endDate: { $gte: reqStart },
  });

  if (conflict) {
    const err = new Error(
      `You already have a ${conflict.status} leave overlapping these dates. Select another date.`
    );
    err.code = "DUPLICATE_LEAVE";
    err.statusCode = 409;
    throw err;
  }

  const leave = await leaveModel.create({
    employee: employeeId,
    startDate: reqStart,
    endDate: reqEnd,
    leaveType,
    reason,
  });

  await leave.populate("employee");

  const admins = await adminService.getAllAdmins();

  for (const admin of admins) {
    await notificationService.createNotification(
      admin._id,
      "leave_approval",
      "New Leave Request",
      `${leave.employee.name} has requested ${leaveType} from ${reqStart.toDateString()} to ${reqEnd.toDateString()}`,
      { leaveId: leave._id, employeeId }
    );
  }

  return leave;
};

module.exports.getAllLeaves = async (employeeId) => {
  const leaves = await leaveModel
    .find({ employee: employeeId })
    .populate("employee")
    .sort({ createdAt: -1 });

  return leaves.map((leave) => ({
    ...leave.toObject(),
    days: calculateInclusiveDays(leave.startDate, leave.endDate),
  }));
};

module.exports.getRecentLeaves = async (employeeId, limit = 5) => {
  const leaves = await leaveModel
    .find({ employee: employeeId })
    .populate("employee")
    .sort({ createdAt: -1 })
    .limit(limit);

  return leaves.map((leave) => ({
    ...leave.toObject(),
    days: calculateInclusiveDays(leave.startDate, leave.endDate),
  }));
};

module.exports.getAllLeavesForAdmin = async () => {
  return await leaveModel.find().populate("employee").sort({ createdAt: -1 });
};

module.exports.getLeaveById = async (id) => {
  const leave = await leaveModel.findById(id).populate("employee");
  if (!leave) {
    throw new Error("Leave not found");
  }
  return leave;
};

module.exports.updateLeave = async (id, updates) => {
  const leave = await leaveModel.findByIdAndUpdate(id, updates, { new: true });
  if (!leave) {
    throw new Error("Leave not found");
  }
  return leave;
};

module.exports.deleteLeave = async (id) => {
  const leave = await leaveModel.findByIdAndDelete(id);
  if (!leave) {
    throw new Error("Leave not found");
  }
  return { message: "Leave deleted successfully" };
};

module.exports.approveLeave = async (id) => {
  const leave = await leaveModel.findById(id).populate("employee");
  if (!leave) {
    throw new Error("Leave not found");
  }

  // Idempotency guard: do not double-increment already approved leaves
  if (leave.status === "approved") {
    return leave;
  }

  const leaveDays = calculateInclusiveDays(leave.startDate, leave.endDate);
  const incFields = getUsageIncrementField(leave.leaveType, leaveDays);
  const employeeId = leave.employee?._id || leave.employee;

  if (incFields && employeeId) {
    await employeeModel.findByIdAndUpdate(employeeId, { $inc: incFields });
  }

  leave.status = "approved";
  await leave.save();

  await notificationService.createNotification(
    employeeId,
    "leave_approval",
    "Leave Approved",
    `Your leave request from ${new Date(leave.startDate).toDateString()} to ${new Date(leave.endDate).toDateString()} has been approved.`,
    { leaveId: leave._id, status: "approved" }
  );

  return leave;
};

module.exports.rejectLeave = async (id) => {
  const leave = await leaveModel.findById(id);
  if (!leave) {
    throw new Error("Leave not found");
  }

  if (leave.status === "rejected") {
    return leave;
  }

  if (leave.status === "approved") {
    const leaveDays = calculateInclusiveDays(leave.startDate, leave.endDate);
    const decFields = getUsageIncrementField(leave.leaveType, -leaveDays);
    const employeeId = leave.employee?._id || leave.employee;

    if (decFields && employeeId) {
      await employeeModel.findByIdAndUpdate(employeeId, { $inc: decFields });
    }
  }

  leave.status = "rejected";
  await leave.save();

  const employeeId = leave.employee?._id || leave.employee;
  await notificationService.createNotification(
    employeeId,
    "leave_approval",
    "Leave Rejected",
    `Your leave request from ${new Date(leave.startDate).toDateString()} to ${new Date(leave.endDate).toDateString()} has been rejected.`,
    { leaveId: leave._id, status: "rejected" }
  );

  return leave;
};

module.exports.getLeaveBalance = async (employeeId) => {
  if (!employeeId) {
    throw new Error("Employee ID is required");
  }

  const employee = await employeeModel.findById(employeeId);
  if (!employee) {
    throw new Error("Employee not found");
  }

  const casualTotal = Number(employee.totalCasualLeave || 0);
  const sickTotal = Number(employee.totalSickLeave || 0);
  const earnedTotal = Number(employee.totalEarnedLeave || 0);

  const casualUsed = Number(employee.casualLeaveUsed || 0);
  const sickUsed = Number(employee.sickLeaveUsed || 0);
  const earnedUsed = Number(employee.earnedLeaveUsed || 0);

  return {
    casualLeave: {
      total: casualTotal,
      taken: casualUsed,
      balance: Math.max(0, casualTotal - casualUsed),
    },
    sickLeave: {
      total: sickTotal,
      taken: sickUsed,
      balance: Math.max(0, sickTotal - sickUsed),
    },
    earnedLeave: {
      total: earnedTotal,
      taken: earnedUsed,
      balance: Math.max(0, earnedTotal - earnedUsed),
    },
    annualLeave: {
      taken: casualUsed + earnedUsed,
      balance: Math.max(0, casualTotal + earnedTotal - (casualUsed + earnedUsed)),
    },
    personalLeave: {
      taken: 0,
      balance: 0,
    },
    totalUsed: casualUsed + sickUsed + earnedUsed,
    totalRemaining: Math.max(
      0,
      casualTotal + sickTotal + earnedTotal - (casualUsed + sickUsed + earnedUsed)
    ),
  };
};

module.exports.appointLeaveBalances = async (employeeId) => {
  if (!employeeId) {
    throw new Error("Employee ID is required");
  }

  const employee = await employeeModel.findById(employeeId);
  if (!employee) {
    throw new Error("Employee not found");
  }

  employee.totalCasualLeave = 6;
  employee.totalSickLeave = 6;
  employee.totalEarnedLeave = 12;

  employee.casualLeaveUsed = 0;
  employee.sickLeaveUsed = 0;
  employee.earnedLeaveUsed = 0;
  employee.totalUsed = 0;

  await employee.save();
  return employee;
};