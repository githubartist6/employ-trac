const employeeService = require("../services/employee.service");
const notificationService = require("../services/notification.service");
const upload = require("../middleware/upload.middleware");

// Note: getEmployeeByEmail is not defined in service, but used in login. Perhaps add it or remove.

class EmployeeController {
  // Create a new employee
  async createEmployee(req, res) {
    try {
      const { name, email, password, dateOfJoining, ...other } = req.body;
      const employeeData = {
        name,
        email,
        password,
        role: "employee",
        company: "default",
        dateOfJoining,
        ...other,
      };
      const employee = await employeeService.createEmployee(employeeData);
      res.status(201).json({
        success: true,
        data: employee,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get all employees
  async getAllEmployees(req, res) {
    try {
      const employees = await employeeService.getAllEmployees();
      res.status(200).json({
        success: true,
        data: employees,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get employee by ID
  async getEmployeeById(req, res) {
    try {
      const employee = await employeeService.getEmployeeById(req.params.id);
      res.status(200).json({
        success: true,
        data: employee,
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Update employee
  async updateEmployee(req, res) {
    try {
      let updateData = { ...req.body };

      // Handle profile picture upload
      if (req.file) {
        updateData.profilePicture = 'uploads/' + req.file.filename;
      }

      const employee = await employeeService.updateEmployee(
        req.params.id,
        updateData
      );
      res.status(200).json({
        success: true,
        data: employee,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Delete employee
  async deleteEmployee(req, res) {
    try {
      const result = await employeeService.deleteEmployee(req.params.id);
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

  // Login employee
  async loginEmployee(req, res) {
    const { email, password } = req.body;
    try {
      const result = await employeeService.loginEmployee(email, password);
      res.status(200).json({
        success: true,
        data: result,
      });
      return;
    } catch (error) {
      // Send security alert on login failure (only if employee exists, i.e., wrong password)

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
      const employeeId = req.user.id; // Assuming req.user is set by authenticateToken middleware
      const profile = await employeeService.getEmployeeProfile(employeeId);
      res.status(200).json({
        success: true,
        data: profile,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get employee dashboard data
  async getEmployeeDashboard(req, res) {
    try {
      // Get employeeId from req.user
      const employeeId = req.user.id; // Assuming req.user is set by authenticateToken middleware
      const profile = await employeeService.getEmployeeProfile(employeeId);
      const attendanceSummary =
        await employeeService.getAttendanceSummary(employeeId);
      const recentLeaves = await employeeService.getRecentLeaves(employeeId);
      const pendingReimbursements =
        await employeeService.getPendingReimbursements(employeeId);
      const recentAttendance = await employeeService.getRecentAttendance(employeeId);

      res.status(200).json({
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
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
}

module.exports = new EmployeeController();
