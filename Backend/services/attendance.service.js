const attendanceModel = require("../models/attendance.model");
const notificationService = require("./notification.service");
const adminService = require("./admin.service");

// Validate location data
const validateLocation = (location) => {
  if (!location) {
    throw new Error("Location is required");
  }

  const latitude = Number(location.latitude);
  const longitude = Number(location.longitude);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error("Invalid location coordinates");
  }

  return {
    latitude,
    longitude,
    address: location.address || "",
    accuracy: location.accuracy ?? null,
    capturedAt: location.capturedAt
      ? new Date(location.capturedAt)
      : new Date(),
  };
};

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
    checkInLocation: location,
    locationHistory: location
      ? [{
          ...validateLocation(location),
          receivedAt: new Date(),
        }]
      : [],
    trackingActive: true,
    trackingStartedAt: new Date(),
    status: "present",
  });

  const savedAttendance = await attendance.save();

  await savedAttendance.populate("employee");

  const admins = await adminService.getAllAdmins();

  for (const admin of admins) {
    await notificationService.createNotification(
      admin._id,
      "attendance",
      "Employee Check-in",
      `${savedAttendance.employee.name} has checked in at ${checkInTime}`,
      { attendanceId: savedAttendance._id, employeeId: employee }
    );
  }

  return savedAttendance;
};

// Save employee background location updates
module.exports.addLocationUpdate = async (attendanceId, location) => {
  const cleanLocation = validateLocation(location);

  const attendance = await attendanceModel.findOne({
    _id: attendanceId,
    trackingActive: true,
    $or: [
      { checkOutTime: "" },
      { checkOutTime: null },
      { checkOutTime: { $exists: false } },
    ],
  });

  if (!attendance) {
    throw new Error("Active attendance not found");
  }

  attendance.locationHistory.push({
    ...cleanLocation,
    receivedAt: new Date(),
  });

  attendance.location = cleanLocation;
  attendance.lastLocationUpdate = new Date();

  await attendance.save();

  return attendance;
};

// Stop employee location tracking during checkout
module.exports.stopAttendanceTracking = async (attendanceId, location) => {
  const attendance = await attendanceModel.findById(attendanceId);

  if (!attendance) {
    throw new Error("Attendance record not found");
  }

  if (attendance.checkOutTime) {
    throw new Error("Employee has already checked out");
  }

  if (location) {
    const cleanLocation = validateLocation(location);

    attendance.checkOutLocation = cleanLocation;
    attendance.location = cleanLocation;

    attendance.locationHistory.push({
      ...cleanLocation,
      receivedAt: new Date(),
    });
  }

  attendance.trackingActive = false;
  attendance.trackingStoppedAt = new Date();

  await attendance.save();

  return attendance;
};

// Delete ONLY location data older than 15 days
module.exports.cleanupOldLocations = async () => {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - 15);

  // Find attendance records containing old location data
  const attendances = await attendanceModel.find({
    $or: [
      { "location.capturedAt": { $lt: cutoffDate } },
      { "checkInLocation.capturedAt": { $lt: cutoffDate } },
      { "checkOutLocation.capturedAt": { $lt: cutoffDate } },
      { "locationHistory.receivedAt": { $lt: cutoffDate } },
      {
        "locationHistory.receivedAt": { $exists: false },
        "locationHistory.capturedAt": { $lt: cutoffDate },
      },
    ],
  });

  let deletedLocations = 0;

  for (const attendance of attendances) {
    let changed = false;

    // Remove old location history entries
    const oldHistoryLength = attendance.locationHistory?.length || 0;

    attendance.locationHistory = (attendance.locationHistory || []).filter(
      (item) => {
        // Server receivedAt is preferred for retention
        const locationDate = item.receivedAt || item.capturedAt;

        if (!locationDate) return true;

        return new Date(locationDate) >= cutoffDate;
      }
    );

    const removedHistory =
      oldHistoryLength - attendance.locationHistory.length;

    if (removedHistory > 0) {
      deletedLocations += removedHistory;
      changed = true;
    }

    // Remove old latest location
    if (
      attendance.location?.capturedAt &&
      new Date(attendance.location.capturedAt) < cutoffDate
    ) {
      attendance.location = null;
      deletedLocations++;
      changed = true;
    }

    // Remove old check-in GPS location
    if (
      attendance.checkInLocation?.capturedAt &&
      new Date(attendance.checkInLocation.capturedAt) < cutoffDate
    ) {
      attendance.checkInLocation = null;
      deletedLocations++;
      changed = true;
    }

    // Remove old check-out GPS location
    if (
      attendance.checkOutLocation?.capturedAt &&
      new Date(attendance.checkOutLocation.capturedAt) < cutoffDate
    ) {
      attendance.checkOutLocation = null;
      deletedLocations++;
      changed = true;
    }

    // Save only if location data changed
    if (changed) {
      await attendance.save();
    }
  }

  console.log(
    `Location cleanup completed. Deleted ${deletedLocations} old location entries.`
  );

  return {
    success: true,
    deletedLocations,
  };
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

  if (diffMs < 0) return 0;

  const hours = diffMs / (1000 * 60 * 60);

  return Math.round(hours * 100) / 100;
};