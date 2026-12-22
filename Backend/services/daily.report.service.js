const dailyReportModel = require("../models/daily.report.model");
const notificationService = require("./notification.service");
const adminService = require("./admin.service");

module.exports.submitDailyReport = async ({
  employeeId,
  date,
  tasks,
  hoursWorked,
  challengeFaced,
  nextSteps,
  notes,
}) => {
  if (!employeeId || !date || !hoursWorked) {
    throw new Error("Missing required fields");
  }

  const dailyReport = await dailyReportModel.create({
    employee: employeeId,
    date,
    tasks,
    hoursWorked,
    challengeFaced,
    nextSteps,
    notes,
  });

  // Populate employee to get name
  await dailyReport.populate('employee');

  // Get all admins
  const admins = await adminService.getAllAdmins();

  // Create notifications for all admins
  for (const admin of admins) {
    await notificationService.createNotification(
      admin._id,
      'general',
      'New Daily Report Submitted',
      `${dailyReport.employee.name} has submitted a daily report for ${new Date(date).toDateString()}`,
      { dailyReportId: dailyReport._id, employeeId: employeeId }
    );
  }

  return dailyReport;
};

// Get all daily reports
module.exports.getAllDailyReports = async () => {
  return await dailyReportModel.find().populate('employee');
};

// Get daily reports for a specific employee
module.exports.getMyDailyReports = async (employeeId) => {
  return await dailyReportModel.find({ employee: employeeId }).populate('employee');
};

// Get daily report by ID
module.exports.getDailyReportById = async (id) => {
  const dailyReport = await dailyReportModel.findById(id).populate('employee');
  if (!dailyReport) {
    throw new Error("Daily report not found");
  }
  return dailyReport;
};

// Update daily report
module.exports.updateDailyReport = async (id, updates) => {
  const dailyReport = await dailyReportModel.findByIdAndUpdate(id, updates, { new: true });
  if (!dailyReport) {
    throw new Error("Daily report not found");
  }
  return dailyReport;
};

// Delete daily report
module.exports.deleteDailyReport = async (id) => {
  const dailyReport = await dailyReportModel.findByIdAndDelete(id);
  if (!dailyReport) {
    throw new Error("Daily report not found");
  }
  return { message: "Daily report deleted successfully" };
};
