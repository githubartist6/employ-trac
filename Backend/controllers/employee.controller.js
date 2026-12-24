
const employeeService = require("../services/employee.service");
const notificationService = require("../services/notification.service");

class EmployeeController {
  // Create a new employee - Admin only
  async createEmployee(req, res) {
    try {
      const {
        name,
        email,
        password,
        company,
        phone,
        position,
        department,
        address,
        dateOfJoining,
      } = req.body;

      const employee = await employeeService.createEmployee({
        name,
        email,
        password,
        role: "employee",
        company: company || req.user.company,
        phone,
        position,
        department,
        address,
        dateOfJoining,
        createdBy: req.user.id,
      });

      return res.status(201).json({
        success: true,
        message: "Employee created successfully",
        data: employee,
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get all employees
  async getAllEmployees(req, res) {
    try {
      const employees = await employeeService.getAllEmployees();

      return res.status(200).json({
        success: true,
        data: employees,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get employee by ID
  async getEmployeeById(req, res) {
    try {
      const employee = await employeeService.getEmployeeById(req.params.id);

      return res.status(200).json({
        success: true,
        data: employee,
      });
    } catch (error) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Update employee - Admin only
  async updateEmployee(req, res) {
    try {
      const allowedFields = [
        "name",
        "email",
        "phone",
        "position",
        "department",
        "address",
        "dateOfJoining",
      ];

      const updateData = {};

      allowedFields.forEach((field) => {
        if (req.body[field] !== undefined) {
          updateData[field] = req.body[field];
        }
      });

      if (req.file) {
        updateData.profilePicture = "uploads/" + req.file.filename;
      }

      const employee = await employeeService.updateEmployee(
        req.params.id,
        updateData
      );

      return res.status(200).json({
        success: true,
        message: "Employee updated successfully",
        data: employee,
      });
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Delete employee
  async deleteEmployee(req, res) {
    try {
      const result = await employeeService.deleteEmployee(req.params.id);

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

  // Login employee
  async loginEmployee(req, res) {
    const { email, password } = req.body;

    try {
      const result = await employeeService.loginEmployee(email, password);

      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      try {
        const employee = await employeeService.findEmployeeByEmail(email);

        if (employee) {
          await notificationService.sendSecurityAlert(
            employee._id,
            "Failed Login Attempt",
            `Failed login attempt for email: ${email} from IP: ${req.ip}`
          );
        }
      } catch (alertError) {
        console.error("Error sending security alert:", alertError);
      }

      return res.status(401).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get employee profile
  async getEmployeeProfile(req, res) {
    try {
      const employeeId = req.user.id;
      const profile = await employeeService.getEmployeeProfile(employeeId);

      return res.status(200).json({
        success: true,
        data: profile,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get employee dashboard
  async getEmployeeDashboard(req, res) {
    try {
      const employeeId = req.user.id;

      const profile = await employeeService.getEmployeeProfile(employeeId);
      const attendanceSummary =
        await employeeService.getAttendanceSummary(employeeId);
      const recentLeaves =
        await employeeService.getRecentLeaves(employeeId);
      const pendingReimbursements =
        await employeeService.getPendingReimbursements(employeeId);
      const recentAttendance =
        await employeeService.getRecentAttendance(employeeId);

      return res.status(200).json({
        success: true,
        data: {
          profile,
          attendanceSummary,
          recentLeaves,
          pendingReimbursements,
          recentAttendance,
        },
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
}

module.exports = new EmployeeController();
