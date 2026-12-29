const jwt = require("jsonwebtoken");

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Access token required",
    });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({
        success: false,
        message: "Invalid or expired token",
      });
    }

    req.user = user;
    next();
  });
};

// Admin and superadmin only
const adminOnly = (req, res, next) => {
  if (!req.user || !["admin", "superadmin"].includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: "Access denied. Admin only.",
    });
  }

  next();
};

// Admin or the employee themselves
const adminOrSelf = (req, res, next) => {
  const isAdmin = ["admin", "superadmin"].includes(req.user?.role);
  const isSelf = req.user?.id?.toString() === req.params.employeeId?.toString();

  if (!isAdmin && !isSelf) {
    return res.status(403).json({
      success: false,
      message: "Access denied. Admin or self only.",
    });
  }

  next();
};

module.exports = {
  authenticateToken,
  adminOnly,
  adminOrSelf,
};