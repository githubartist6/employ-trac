const dailyReportService = require('../services/daily.report.service');

module.exports.submitDailyReport = async (req, res) => {
  try {
    const dailyReport = await dailyReportService.submitDailyReport(req.body);
    res.status(201).json(dailyReport);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

module.exports.getMyDailyReports = async (req, res) => {
  try {
    const employeeId = req.user.id; // Get employee ID from JWT token
    const dailyReports = await dailyReportService.getMyDailyReports(employeeId);
    res.status(200).json(dailyReports);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

  // Get daily reports for a specific employee (admin)
  module.exports.getDailyReportsByEmployee = async (req, res) => {
    try {
      const employeeId = req.params.employeeId;
      const reports = await dailyReportService.getMyDailyReports(employeeId);
      res.status(200).json({
        success: true,
        data: reports,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

module.exports.getAllDailyReports = async (req, res) => {
  try {
    const dailyReports = await dailyReportService.getAllDailyReports();
    res.status(200).json(dailyReports);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports.getDailyReportById = async (req, res) => {
  try {
    const dailyReport = await dailyReportService.getDailyReportById(req.params.id);
    res.status(200).json(dailyReport);
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
};

module.exports.updateDailyReport = async (req, res) => {
  try {
    const dailyReport = await dailyReportService.updateDailyReport(req.params.id, req.body);
    res.status(200).json(dailyReport);
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
};

module.exports.deleteDailyReport = async (req, res) => {
  try {
    const result = await dailyReportService.deleteDailyReport(req.params.id);
    res.status(200).json(result);
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
};
