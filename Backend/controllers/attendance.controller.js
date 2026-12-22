const attendanceService = require("../services/attendance.service");

class AttendanceController {
  // Check-in (create attendance record)
  async checkIn(req, res) {
    try {
      const { employee, date, checkInTime, location } = req.body;
      const attendanceData = {
        employee: employee || req.user.id, // Use req.user.id if not provided
        date: date || new Date(),
        checkInTime,
        location,
      };
      const attendance =
        await attendanceService.createAttendance(attendanceData);
      res.status(201).json({
        success: true,
        data: attendance,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Check-out (update attendance record)
  async checkOut(req, res) {
    try {
      const { checkOutTime, location } = req.body;

      // Get today's attendance for the employee
      const todayAttendance = await attendanceService.getTodayAttendance(
        req.user.id
      );
      if (!todayAttendance) {
        return res.status(404).json({
          success: false,
          message: "No check-in record found for today",
        });
      }

      const updates = { checkOutTime };
      if (location) {
        updates.location = location;
      }

      // Calculate total hours
      const totalHours = attendanceService.calculateTotalHours(
        todayAttendance.checkInTime,
        checkOutTime
      );
      updates.totalHours = totalHours;

      const attendance = await attendanceService.updateAttendance(
        todayAttendance._id,
        updates
      );
      res.status(200).json({
        success: true,
        data: attendance,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get attendance by ID
  async getAttendanceById(req, res) {
    try {
      const attendance = await attendanceService.getAttendanceById(
        req.params.id
      );
      res.status(200).json({
        success: true,
        data: attendance,
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get attendance records for current employee
  async getMyAttendance(req, res) {
    try {
      const { startDate, endDate } = req.query;
      const attendances = await attendanceService.getAttendanceByEmployee(
        req.user.id,
        startDate,
        endDate
      );
      res.status(200).json({
        success: true,
        data: attendances,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get attendance records for a specific employee (admin)
  async getAttendanceByEmployee(req, res) {
    try {
      const { startDate, endDate } = req.query;
      const employeeId = req.params.employeeId;
      const attendances = await attendanceService.getAttendanceByEmployee(
        employeeId,
        startDate,
        endDate
      );
      res.status(200).json({
        success: true,
        data: attendances,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get all attendance records (admin)
  async getAllAttendance(req, res) {
    try {
      const { startDate, endDate } = req.query;
      const attendances = await attendanceService.getAllAttendance(
        startDate,
        endDate
      );
      res.status(200).json({
        success: true,
        data: attendances,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Update attendance record
  async updateAttendance(req, res) {
    try {
      const attendance = await attendanceService.updateAttendance(
        req.params.id,
        req.body
      );
      res.status(200).json({
        success: true,
        data: attendance,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Delete attendance record
  async deleteAttendance(req, res) {
    try {
      const result = await attendanceService.deleteAttendance(req.params.id);
      res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get today's attendance for current employee
  async getTodayAttendance(req, res) {
    try {
      const attendance = await attendanceService.getTodayAttendance(
        req.user.id
      );
      res.status(200).json({
        success: true,
        data: attendance,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
}

module.exports = new AttendanceController();
