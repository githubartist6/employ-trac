const leaveService = require("../services/leave.service");

class LeaveController {
  // Submit a new leave
  async submitLeave(req, res) {
    try {
      const { startDate, endDate, leaveType, reason } = req.body;

      const leave = await leaveService.submitLeave({
        employeeId: req.user.id,
        startDate,
        endDate,
        leaveType,
        reason,
      });

      res.status(201).json({
        success: true,
        data: leave,
      });
    } catch (error) {
      const isDuplicate =
        error.code === "DUPLICATE_LEAVE" || error.statusCode === 409;

      res.status(isDuplicate ? 409 : 400).json({
        success: false,
        code: isDuplicate ? "DUPLICATE_LEAVE" : undefined,
        message: error.message,
      });
    }
  }

  // Get all leaves for the authenticated employee
  async getAllLeaves(req, res) {
    try {
      const employeeId = req.user.id;
      const leaves = await leaveService.getAllLeaves(employeeId);
      res.status(200).json({
        success: true,
        data: leaves,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get leave by ID
  async getLeaveById(req, res) {
    try {
      const leave = await leaveService.getLeaveById(req.params.id);

      const isAdmin =
        req.user.role === "admin" || req.user.role === "superadmin";

      const leaveEmployeeId = leave.employee?._id || leave.employee;

      if (!isAdmin && String(leaveEmployeeId) !== String(req.user.id)) {
        return res.status(403).json({
          success: false,
          message: "You can only view your own leave details.",
        });
      }

      res.status(200).json({
        success: true,
        data: leave,
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Update leave
  async updateLeave(req, res) {
    try {
      const leave = await leaveService.updateLeave(req.params.id, req.body);
      res.status(200).json({
        success: true,
        data: leave,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Delete leave
  async deleteLeave(req, res) {
    try {
      const result = await leaveService.deleteLeave(req.params.id);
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

  // Approve leave
  async approveLeave(req, res) {
    try {
      const leave = await leaveService.approveLeave(req.params.id);
      res.status(200).json({
        success: true,
        data: leave,
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Reject leave
  async rejectLeave(req, res) {
    try {
      const leave = await leaveService.rejectLeave(req.params.id);
      res.status(200).json({
        success: true,
        data: leave,
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get all pending leaves for admin
  async getAllPendingLeaves(req, res) {
    try {
      const leaves = await leaveService.getAllPendingLeaves();
      res.status(200).json({
        success: true,
        data: leaves,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get all leaves for admin
  async getAllLeavesForAdmin(req, res) {
    try {
      const leaves = await leaveService.getAllLeavesForAdmin();
      res.status(200).json({
        success: true,
        data: leaves,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get leave balance for current employee
  async getLeaveBalance(req, res) {
    try {
      const employeeId = req.user.id;
      const balance = await leaveService.getLeaveBalance(employeeId);
      res.status(200).json({
        success: true,
        data: balance,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get leaves for a specific employee (admin)
  async getLeavesByEmployee(req, res) {
    try {
      const employeeId = req.params.employeeId;
      const leaves = await leaveService.getAllLeaves(employeeId);
      res.status(200).json({
        success: true,
        data: leaves,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get leave balance for a specific employee (admin)
  async getLeaveBalanceForEmployee(req, res) {
    try {
      const employeeId = req.params.employeeId;
      const balance = await leaveService.getLeaveBalance(employeeId);
      res.status(200).json({
        success: true,
        data: balance,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get recent leaves for current employee
  async getRecentLeavesForCurrentUser(req, res) {
    try {
      const employeeId = req.user.id;
      const leaves = await leaveService.getRecentLeaves(employeeId);
      res.status(200).json({
        success: true,
        data: leaves,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get recent leaves for a specific employee
  async getRecentLeaves(req, res) {
    try {
      const employeeId = req.params.employeeId;
      const leaves = await leaveService.getRecentLeaves(employeeId);
      res.status(200).json({
        success: true,
        data: leaves,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Appoint leave balances annually for an employee (Admin only)
  async appointLeaveBalances(req, res) {
    try {
      const employee = await leaveService.appointLeaveBalances(
        req.params.employeeId
      );
      res.status(200).json({
        success: true,
        data: employee,
        message: "Leave balances appointed successfully",
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }
}

module.exports = new LeaveController();