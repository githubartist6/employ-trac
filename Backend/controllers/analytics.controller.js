
const analyticsService = require("../services/analytics.service");

module.exports.getAttendanceTrends = async (req, res) => {
  try {
    const data = await analyticsService.getAttendanceTrends();
    res.status(200).json(data);
  } catch (error) {
    console.error("Attendance analytics error:", error);
    res.status(500).json({ message: error.message });
  }
};

module.exports.getLeaveUtilization = async (req, res) => {
  try {
    const data = await analyticsService.getLeaveUtilization();
    res.status(200).json(data);
  } catch (error) {
    console.error("Leave analytics error:", error);
    res.status(500).json({ message: error.message });
  }
};

module.exports.getExpenseDistribution = async (req, res) => {
  try {
    const data = await analyticsService.getExpenseDistribution();
    res.status(200).json(data);
  } catch (error) {
    console.error("Expense analytics error:", error);
    res.status(500).json({ message: error.message });
  }
};

module.exports.getTaskMetrics = async (req, res) => {
  try {
    const data = await analyticsService.getTaskMetrics();
    res.status(200).json(data);
  } catch (error) {
    console.error("Task analytics error:", error);
    res.status(500).json({ message: error.message });
  }
};

module.exports.getKeyMetrics = async (req, res) => {
  try {
    const data = await analyticsService.getKeyMetrics();
    res.status(200).json(data);
  } catch (error) {
    console.error("Key metrics error:", error);
    res.status(500).json({ message: error.message });
  }
};

module.exports.getRecentReports = async (req, res) => {
  try {
    const data = await analyticsService.getRecentReports();
    res.status(200).json(data);
  } catch (error) {
    console.error("Recent reports error:", error);
    res.status(500).json({ message: error.message });
  }
};
