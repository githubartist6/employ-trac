const leaveModel = require("../models/leave.model");
const notificationService = require("./notification.service");
const adminService = require("./admin.service");
const employeeModel = require("../models/employee.model");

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

  const leave = await leaveModel.create({
    employee: employeeId,
    startDate,
    endDate,
    leaveType,
    reason,
  });

  // Populate employee to get name
  await leave.populate("employee");

  // Get all admins
  const admins = await adminService.getAllAdmins();

  // Create notifications for all admins
  for (const admin of admins) {
    await notificationService.createNotification(
      admin._id,
      "leave_approval",
      "New Leave Request",
      `${leave.employee.name} has requested ${leaveType} from ${new Date(startDate).toDateString()} to ${new Date(endDate).toDateString()}`,
      { leaveId: leave._id, employeeId: employeeId }
    );
  }

  return leave;
};

// Get all leaves for a specific employee
module.exports.getAllLeaves = async (employeeId) => {
  const leaves = await leaveModel
    .find({ employee: employeeId })
    .populate("employee");
  // Calculate days for each leave
  return leaves.map((leave) => {
    const start = new Date(leave.startDate);
    const end = new Date(leave.endDate);
    const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
    return { ...leave.toObject(), days };
  });
};

// Get recent leaves for a specific employee
module.exports.getRecentLeaves = async (employeeId, limit = 5) => {
  const leaves = await leaveModel
    .find({ employee: employeeId })
    .populate("employee")
    .sort({ createdAt: -1 })
    .limit(limit);
  // Calculate days for each leave
  return leaves.map((leave) => {
    const start = new Date(leave.startDate);
    const end = new Date(leave.endDate);
    const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
    return { ...leave.toObject(), days };
  });
};

// Get all leaves for admin (all employees)
module.exports.getAllLeavesForAdmin = async () => {
  return await leaveModel.find().populate("employee").sort({ createdAt: -1 });
};

// Get leave by ID
module.exports.getLeaveById = async (id) => {
  const leave = await leaveModel.findById(id).populate("employee");
  if (!leave) {
    throw new Error("Leave not found");
  }
  return leave;
};

// Update leave
module.exports.updateLeave = async (id, updates) => {
  const leave = await leaveModel.findByIdAndUpdate(id, updates, { new: true });
  if (!leave) {
    throw new Error("Leave not found");
  }
  return leave;
};

// Delete leave
module.exports.deleteLeave = async (id) => {
  const leave = await leaveModel.findByIdAndDelete(id);
  if (!leave) {
    throw new Error("Leave not found");
  }
  return { message: "Leave deleted successfully" };
};

// Approve leave
module.exports.approveLeave = async (id) => {
  const leave = await leaveModel.findById(id).populate("employee");
  if (!leave) {
    throw new Error("Leave not found");
  }

  // Calculate leave days
  const start = new Date(leave.startDate);
  const end = new Date(leave.endDate);
  const leaveDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;

  // Determine which field to increment
  let updateField = {};
  if (leave.leaveType === "CL-CasualLeave") {
    updateField = {
      $inc: { casualLeaveUsed: leaveDays, totalUsed: leaveDays },
    };
  } else if (leave.leaveType === "SL-SickLeave") {
    updateField = { $inc: { sickLeaveUsed: leaveDays, totalUsed: leaveDays } };
  } else if (leave.leaveType === "EL-EarnedLeave") {
    updateField = {
      $inc: { earnedLeaveUsed: leaveDays, totalUsed: leaveDays },
    };
  }

  // Update employee leave used
  await employeeModel.findByIdAndUpdate(leave.employee, updateField);

  // Update leave status
  leave.status = "approved";
  await leave.save();

  // Create notification
  await notificationService.createNotification(
    leave.employee._id,
    "leave_approval",
    "Leave Approved",
    `Your leave request from ${leave.startDate.toDateString()} to ${leave.endDate.toDateString()} has been approved.`,
    { leaveId: leave._id, status: "approved" }
  );

  return leave;
};

// Reject leave
module.exports.rejectLeave = async (id) => {
  const leave = await leaveModel.findById(id);
  if (!leave) {
    throw new Error("Leave not found");
  }

  // If previously approved, decrement the used counts
  if (leave.status === "approved") {
    // Calculate leave days
    const start = new Date(leave.startDate);
    const end = new Date(leave.endDate);
    const leaveDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;

    // Determine which field to decrement
    let updateField = {};
    if (leave.leaveType === "CL-CasualLeave") {
      updateField = {
        $inc: { casualLeaveUsed: -leaveDays, totalUsed: -leaveDays },
      };
    } else if (leave.leaveType === "SL-SickLeave") {
      updateField = {
        $inc: { sickLeaveUsed: -leaveDays, totalUsed: -leaveDays },
      };
    } else if (leave.leaveType === "EL-EarnedLeave") {
      updateField = {
        $inc: { earnedLeaveUsed: -leaveDays, totalUsed: -leaveDays },
      };
    }

    // Update employee leave used
    await employeeModel.findByIdAndUpdate(leave.employee, updateField);
  }

  // Update leave status
  leave.status = "rejected";
  await leave.save();

  // Create notification
  await notificationService.createNotification(
    leave.employee._id,
    "leave_approval",
    "Leave Rejected",
    `Your leave request from ${leave.startDate.toDateString()} to ${leave.endDate.toDateString()} has been rejected.`,
    { leaveId: leave._id, status: "rejected" }
  );

  return leave;
};

// Get leave balance for an employee
module.exports.getLeaveBalance = async (employeeId) => {
  if (!employeeId) {
    throw new Error("Employee ID is required");
  }

  const employee = await employeeModel.findById(employeeId);
  if (!employee) {
    throw new Error("Employee not found");
  }

  return {
    annualLeave: {
      taken: employee.casualLeaveUsed + employee.earnedLeaveUsed,
      balance:
        (employee.totalCasualLeave || 0) +
        (employee.totalEarnedLeave || 0) -
        (employee.casualLeaveUsed + employee.earnedLeaveUsed),
    },
    sickLeave: {
      taken: employee.sickLeaveUsed,
      balance: (employee.totalSickLeave || 0) - employee.sickLeaveUsed,
    },
    personalLeave: {
      taken: 0, // Assuming no personal leave tracking
      balance: 0,
    },
  };
};

// Appoint leave balances annually for an employee
/**
 * Appoints leave balances for an employee annually.
 * Sets the total casual leave to 6, sick leave to 6, and earned leave to 12.
 * Resets the used leaves to 0 for the new year.
 * @param {string} employeeId - The ID of the employee
 * @returns {object} - The updated employee object
 */
module.exports.appointLeaveBalances = async (employeeId) => {
  if (!employeeId) {
    throw new Error("Employee ID is required");
  }

  const employee = await employeeModel.findById(employeeId);
  if (!employee) {
    throw new Error("Employee not found");
  }

  // Set appointed leave balances
  employee.totalCasualLeave = 6;
  employee.totalSickLeave = 6;
  employee.totalEarnedLeave = 12;

  // Reset used leaves for the new year
  employee.casualLeaveUsed = 0;
  employee.sickLeaveUsed = 0;
  employee.earnedLeaveUsed = 0;
  employee.totalUsed = 0;

  await employee.save();
  return employee;
};
