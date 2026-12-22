const employeeModel = require("../models/employee.model");
const attendanceModel = require("../models/attendance.model");
const leaveModel = require("../models/leave.model");
const reimburseModel = require("../models/reimburse.model");

// Create a new employee
module.exports.createEmployee = async ({
  name,
  email,
  password,
  role,
  company,
  phone,
  position,
  department,
  address,
  dateOfJoining,
  createdBy,
}) => {
  if (!name || !email || !password || !role || !company || !createdBy) {
    throw new Error("Please provide all the required fields");
  }
  const hashedPassword = await employeeModel.hashPassword(password);
  const employee = employeeModel({
    name,
    email,
    password: hashedPassword,
    role,
    company,
    phone,
    position,
    department,
    address,
    dateOfJoining,
    createdBy,
  });
  return await employee.save();
};

// Get all employees
module.exports.getAllEmployees = async () => {
  return await employeeModel.find();
};

// Get employee by ID
module.exports.getEmployeeById = async (id) => {
  const employee = await employeeModel.findById(id);
  if (!employee) {
    throw new Error("Employee not found");
  }
  return employee;
};

// Update employee
module.exports.updateEmployee = async (id, updates) => {
  const employee = await employeeModel.findByIdAndUpdate(id, updates, {
    new: true,
  });
  if (!employee) {
    throw new Error("Employee not found");
  }
  return employee;
};

// Delete employee
module.exports.deleteEmployee = async (id) => {
  const employee = await employeeModel.findByIdAndDelete(id);
  if (!employee) {
    throw new Error("Employee not found");
  }
  return { message: "Employee deleted successfully" };
};

// Login employee
module.exports.loginEmployee = async (email, password) => {
  const employee = await employeeModel.findOne({ email }).select("+password");
  if (!employee) {
    throw new Error("Employee not found");
  }
  const isMatch = await employee.comparePassword(password);
  if (!isMatch) {
    throw new Error("Invalid credentials");
  }
  const token = employee.getSignedJwtToken();
  return { employee, token };
};

// Get employee by email
module.exports.getEmployeeByEmail = async (email) => {
  const employee = await employeeModel.findOne({ email });
  if (!employee) {
    throw new Error("Employee not found");
  }
  return employee;
};

// Find employee by email (does not throw if not found)
module.exports.findEmployeeByEmail = async (email) => {
  return await employeeModel.findOne({ email });
};

// Get employee profile
module.exports.getEmployeeProfile = async (id) => {
  const employee = await employeeModel.findById(id).select("-password");
  if (!employee) {
    throw new Error("Employee not found");
  }

  // Recalculate leave used counts based on approved leaves
  const approvedLeaves = await leaveModel.find({
    employee: id,
    status: "approved",
  });

  let casualLeaveUsed = 0;
  let sickLeaveUsed = 0;
  let earnedLeaveUsed = 0;
  let totalUsed = 0;

  approvedLeaves.forEach((leave) => {
    const start = new Date(leave.startDate);
    const end = new Date(leave.endDate);
    const leaveDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;

    if (leave.leaveType === "CL-CasualLeave") {
      casualLeaveUsed += leaveDays;
    } else if (leave.leaveType === "SL-SickLeave") {
      sickLeaveUsed += leaveDays;
    } else if (leave.leaveType === "EL-EarnedLeave") {
      earnedLeaveUsed += leaveDays;
    }
    totalUsed += leaveDays;
  });

  // Update the employee with recalculated counts
  employee.casualLeaveUsed = casualLeaveUsed;
  employee.sickLeaveUsed = sickLeaveUsed;
  employee.earnedLeaveUsed = earnedLeaveUsed;
  employee.totalUsed = totalUsed;

  await employee.save();

  return employee;
};

// Get attendance summary
module.exports.getAttendanceSummary = async (id) => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  const attendances = await attendanceModel.find({
    employee: id,
    date: { $gte: startOfMonth, $lte: endOfMonth },
  });

  const present = attendances.filter((a) => a.status === "present").length;
  const absent = attendances.filter((a) => a.status === "absent").length;
  const late = attendances.filter((a) => a.status === "late").length;
  const halfDay = attendances.filter((a) => a.status === "half-day").length;

  // For leave, count approved leave days in month
  const leaves = await leaveModel.find({
    employee: id,
    status: "approved",
    startDate: { $lte: endOfMonth },
    endDate: { $gte: startOfMonth },
  });

  let leaveDays = 0;
  leaves.forEach((leave) => {
    const start =
      leave.startDate > startOfMonth ? leave.startDate : startOfMonth;
    const end = leave.endDate < endOfMonth ? leave.endDate : endOfMonth;
    leaveDays += Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
  });

  const total = present + absent + late + halfDay + leaveDays;
  return { present, absent, leave: leaveDays, total };
};

// Get recent leaves
module.exports.getRecentLeaves = async (id) => {
  const leaves = await leaveModel
    .find({ employee: id })
    .sort({ createdAt: -1 })
    .limit(3);
  return leaves.map((leave) => ({
    id: leave._id,
    type: leave.leaveType,
    dates: `${new Date(leave.startDate).toLocaleDateString()} - ${new Date(leave.endDate).toLocaleDateString()}`,
    status: leave.status.charAt(0).toUpperCase() + leave.status.slice(1),
  }));
};

// Get pending reimbursements
module.exports.getPendingReimbursements = async (id) => {
  const reimbursements = await reimburseModel
    .find({
      employee: id,
      status: { $in: ["pending", "approved"] },
    })
    .sort({ createdAt: -1 })
    .limit(2);
  return reimbursements.map((r) => ({
    id: r._id,
    title: r.title,
    totalAmount: `₹${r.totalAmount}`,
    date: new Date(r.createdAt).toLocaleDateString(),
    status: r.status.charAt(0).toUpperCase() + r.status.slice(1),
  }));
};

// Get recent attendance
module.exports.getRecentAttendance = async (id) => {
  const attendances = await attendanceModel
    .find({ employee: id })
    .sort({ createdAt: -1 })
    .limit(3);
  return attendances.map((a) => ({
    id: a._id,
    date: a.date,
    checkInTime: a.checkInTime,
    checkOutTime: a.checkOutTime,
    totalHours: a.totalHours,
    status: a.status,
  }));
};
