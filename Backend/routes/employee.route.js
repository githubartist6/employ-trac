
const express = require("express");
const router = express.Router();

const employeeController = require("../controllers/employee.controller");
const { authenticateToken } = require("../middleware/auth.middleware");
const upload = require("../middleware/upload.middleware");

// Only Admin and Superadmin can access these routes
const adminOnly = (req, res, next) => {
  if (!["admin", "superadmin"].includes(req.user?.role)) {
    return res.status(403).json({
      success: false,
      message: "Only admin can perform this action",
    });
  }

  next();
};

// Employee login
router.post("/login", employeeController.loginEmployee);

// Create employee - Admin only
router.post(
  "/",
  authenticateToken,
  adminOnly,
  upload.single("profilePicture"),
  employeeController.createEmployee
);

// Get all employees - Admin only
router.get(
  "/",
  authenticateToken,
  adminOnly,
  employeeController.getAllEmployees
);

// Employee dashboard
router.get(
  "/dashboard",
  authenticateToken,
  employeeController.getEmployeeDashboard
);

// Own profile
router.get(
  "/profile",
  authenticateToken,
  employeeController.getEmployeeProfile
);

// Employee details
router.get(
  "/:id",
  authenticateToken,
  employeeController.getEmployeeById
);

// Update employee - Admin only
router.put(
  "/:id",
  authenticateToken,
  adminOnly,
  upload.single("profilePicture"),
  employeeController.updateEmployee
);

// Delete employee - Admin only
router.delete(
  "/:id",
  authenticateToken,
  adminOnly,
  employeeController.deleteEmployee
);

module.exports = router;
