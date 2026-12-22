const attendanceModel = require("../models/attendance.model");
const notificationService = require("./notification.service");
const adminService = require("./admin.service");

// Create a new attendance record (check-in)
module.exports.createAttendance = async ({
  employee,
  date,
  checkInTime,
  location,
}) => {
  if (!employee || !date) {
    throw new Error("Please provide employee and date");
  }
  const attendance = new attendanceModel({
    employee,
    date,
    checkInTime,
    checkOutTime: "",
    location,
    status: "present",
  });
  const savedAttendance = await attendance.save();

  // Populate employee to get name
  await savedAttendance.populate('employee');

  // Get all admins
  const admins = await adminService.getAllAdmins();

  // Create notifications for all admins
  for (const admin of admins) {
    await notificationService.createNotification(
      admin._id,
      'attendance',
      'Employee Check-in',
      `${savedAttendance.employee.name} has checked in at ${checkInTime}`,
      { attendanceId: savedAttendance._id, employeeId: employee }
    );
  }

  return savedAttendance;
};

// Update attendance record (check-out)
module.exports.updateAttendance = async (id, updates) => {
  const attendance = await attendanceModel.findByIdAndUpdate(id, updates, {
    new: true,
  });
  if (!attendance) {
    throw new Error("Attendance record not found");
  }
  return attendance;
};

// Get attendance by ID
module.exports.getAttendanceById = async (id) => {
  const attendance = await attendanceModel.findById(id).populate("employee");
  if (!attendance) {
    throw new Error("Attendance record not found");
  }
  return attendance;
};

// Get attendance records for an employee
module.exports.getAttendanceByEmployee = async (
  employeeId,
  startDate,
  endDate
) => {
  const query = { employee: employeeId };
  if (startDate && endDate) {
    query.date = { $gte: startDate, $lte: endDate };
  }
  return await attendanceModel.find(query).sort({ date: -1 });
};

// Get all attendance records (admin)
module.exports.getAllAttendance = async (startDate, endDate) => {
  const query = {};
  if (startDate && endDate) {
    query.date = { $gte: startDate, $lte: endDate };
  }
  return await attendanceModel
    .find(query)
    .populate("employee")
    .sort({ date: -1 });
};

// Delete attendance record
module.exports.deleteAttendance = async (id) => {
  const attendance = await attendanceModel.findByIdAndDelete(id);
  if (!attendance) {
    throw new Error("Attendance record not found");
  }
  return { message: "Attendance record deleted successfully" };
};

// Get today's attendance for an employee
module.exports.getTodayAttendance = async (employeeId) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  return await attendanceModel.findOne({
    employee: employeeId,
    date: { $gte: today, $lt: tomorrow },
  });
};

// Calculate total hours for an attendance record
module.exports.calculateTotalHours = (checkInTime, checkOutTime) => {
  if (!checkInTime || !checkOutTime) return 0;
  const checkIn = new Date(`1970-01-01T${checkInTime}`);
  const checkOut = new Date(`1970-01-01T${checkOutTime}`);
  if (isNaN(checkIn.getTime()) || isNaN(checkOut.getTime())) return 0;
  const diffMs = checkOut - checkIn;
  if (diffMs < 0) return 0; // If check-out is before check-in, return 0
  const hours = diffMs / (1000 * 60 * 60);
  return Math.round(hours * 100) / 100; // Round to 2 decimal places
};
