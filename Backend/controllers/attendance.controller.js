const attendanceService = require("../services/attendance.service");

class AttendanceController {
  isAdmin(req) {
    return ["admin", "superadmin"].includes(req.user?.role);
  }

  // Check-in
  async checkIn(req, res) {
    try {
      const { date, checkInTime, location } = req.body;

      if (!location) {
        return res.status(400).json({
          success: false,
          message: "Location permission is required for check-in",
        });
      }

      // Always use authenticated employee ID
      const employee = req.user.id;

      const existingAttendance =
        await attendanceService.getTodayAttendance(employee);

      if (existingAttendance) {
        return res.status(400).json({
          success: false,
          message: "Attendance already exists for today",
        });
      }

      const attendance = await attendanceService.createAttendance({
        employee,
        date: date || new Date(),
        checkInTime:
          checkInTime ||
          new Date().toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
            timeZone: "Asia/Kolkata",
          }),
        location,
      });

      return res.status(201).json({
        success: true,
        data: attendance,
        message: "Check-in successful. Location tracking started.",
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Check-out
  async checkOut(req, res) {
    try {
      const { checkOutTime, location } = req.body;

      if (!checkOutTime || !location) {
        return res.status(400).json({
          success: false,
          message: "Check-out time and location are required",
        });
      }

      const todayAttendance =
        await attendanceService.getTodayAttendance(req.user.id);

      if (!todayAttendance) {
        return res.status(404).json({
          success: false,
          message: "No check-in record found for today",
        });
      }

      if (todayAttendance.checkOutTime) {
        return res.status(400).json({
          success: false,
          message: "You have already checked out",
        });
      }

      const totalHours = attendanceService.calculateTotalHours(
        todayAttendance.checkInTime,
        checkOutTime
      );

      // Stop tracking and save checkout location
      const attendance =
        await attendanceService.stopAttendanceTracking(
          todayAttendance._id,
          location
        );

      attendance.checkOutTime = checkOutTime;
      attendance.totalHours = totalHours;

      await attendance.save();

      return res.status(200).json({
        success: true,
        data: attendance,
        message: "Check-out successful. Location tracking stopped.",
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Receive background location updates
  async updateLocation(req, res) {
    try {
      const { attendanceId, location } = req.body;

      if (!attendanceId || !location) {
        return res.status(400).json({
          success: false,
          message: "Attendance ID and location are required",
        });
      }

      const attendance =
        await attendanceService.getAttendanceById(attendanceId);

      const attendanceEmployeeId =
        attendance.employee?._id?.toString() ||
        attendance.employee?.toString();

      if (
        attendanceEmployeeId !== req.user.id.toString()
      ) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to update this location",
        });
      }

      const updatedAttendance =
        await attendanceService.addLocationUpdate(
          attendanceId,
          location
        );

      return res.status(200).json({
        success: true,
        message: "Location updated successfully",
        data: {
          lastLocationUpdate: updatedAttendance.lastLocationUpdate,
          trackingActive: updatedAttendance.trackingActive,
        },
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get attendance by ID
  async getAttendanceById(req, res) {
    try {
      const attendance =
        await attendanceService.getAttendanceById(req.params.id);

      const employeeId =
        attendance.employee?._id?.toString() ||
        attendance.employee?.toString();

      if (
        !this.isAdmin(req) &&
        employeeId !== req.user.id.toString()
      ) {
        return res.status(403).json({
          success: false,
          message: "Access denied",
        });
      }

      return res.status(200).json({
        success: true,
        data: attendance,
      });
    } catch (error) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get current employee attendance
  async getMyAttendance(req, res) {
    try {
      const { startDate, endDate } = req.query;

      const attendances =
        await attendanceService.getAttendanceByEmployee(
          req.user.id,
          startDate,
          endDate
        );

      return res.status(200).json({
        success: true,
        data: attendances,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get specific employee attendance
  async getAttendanceByEmployee(req, res) {
    try {
      const { startDate, endDate } = req.query;

      const attendances =
        await attendanceService.getAttendanceByEmployee(
          req.params.employeeId,
          startDate,
          endDate
        );

      return res.status(200).json({
        success: true,
        data: attendances,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get all attendance
  async getAllAttendance(req, res) {
    try {
      const { startDate, endDate } = req.query;

      const attendances =
        await attendanceService.getAllAttendance(
          startDate,
          endDate
        );

      return res.status(200).json({
        success: true,
        data: attendances,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Update attendance
  async updateAttendance(req, res) {
    try {
      const attendance = await attendanceService.updateAttendance(
        req.params.id,
        req.body
      );

      return res.status(200).json({
        success: true,
        data: attendance,
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Delete attendance
  async deleteAttendance(req, res) {
    try {
      const result = await attendanceService.deleteAttendance(
        req.params.id
      );

      return res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get today's attendance
  async getTodayAttendance(req, res) {
    try {
      const attendance =
        await attendanceService.getTodayAttendance(req.user.id);

      return res.status(200).json({
        success: true,
        data: attendance,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
}

module.exports = new AttendanceController();