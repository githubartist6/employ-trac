const PDFDocument = require("pdfkit");
const ExcelJS = require("exceljs");
const analyticsService = require("../services/analytics.service");

const sendError = (res, error) => {
  console.error("Analytics error:", error);

  res.status(400).json({
    message: error.message || "Unable to fetch analytics data",
  });
};

module.exports.getAttendanceTrends = async (req, res) => {
  try {
    res.json(await analyticsService.getAttendanceTrends(req.query));
  } catch (error) {
    sendError(res, error);
  }
};

module.exports.getLeaveUtilization = async (req, res) => {
  try {
    res.json(await analyticsService.getLeaveUtilization(req.query));
  } catch (error) {
    sendError(res, error);
  }
};

module.exports.getExpenseDistribution = async (req, res) => {
  try {
    res.json(await analyticsService.getExpenseDistribution(req.query));
  } catch (error) {
    sendError(res, error);
  }
};

module.exports.getTaskMetrics = async (req, res) => {
  try {
    res.json(await analyticsService.getTaskMetrics(req.query));
  } catch (error) {
    sendError(res, error);
  }
};

module.exports.getKeyMetrics = async (req, res) => {
  try {
    res.json(await analyticsService.getKeyMetrics(req.query));
  } catch (error) {
    sendError(res, error);
  }
};

module.exports.getRecentReports = async (req, res) => {
  try {
    res.json(await analyticsService.getRecentReports(req.query));
  } catch (error) {
    sendError(res, error);
  }
};

const getExportRows = (reportType, data) => {
  if (reportType === "attendance") {
    return data.trends.map((item) => ({
      Date: item.date,
      Day: item.day,
      "Attendance Percentage": `${item.value}%`,
      Present: item.present,
      "Total Employees": item.totalEmployees,
    }));
  }

  if (reportType === "leave") {
    return data.data.map((item) => ({
      Month: item.month,
      "Approved Leave Days": item.value,
    }));
  }

  if (reportType === "expense") {
    return data.expenseData.map((item) => ({
      Category: item.category,
      Amount: item.amount,
      "Percentage": `${item.percentage}%`,
    }));
  }

  if (reportType === "tasks") {
    return data.data.map((item) => ({
      Month: item.month,
      "Completion Percentage": `${item.value}%`,
      Completed: item.completed,
      "Total Tasks": item.total,
    }));
  }

  return [];
};

const makeCSV = (rows) => {
  if (!rows.length) return "No data available";

  const headers = Object.keys(rows[0]);

  const escapeCSV = (value) => {
    const text = String(value ?? "");
    return `"${text.replace(/"/g, '""')}"`;
  };

  return [
    headers.map(escapeCSV).join(","),
    ...rows.map((row) =>
      headers.map((header) => escapeCSV(row[header])).join(",")
    ),
  ].join("\n");
};

const makePDF = (title, rows) =>
  new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40 });
    const chunks = [];

    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.fontSize(20).text(title, { align: "center" });
    doc.moveDown();

    if (!rows.length) {
      doc.fontSize(12).text("No data available");
    } else {
      doc.fontSize(10);

      rows.forEach((row, index) => {
        if (doc.y > 720) doc.addPage();

        doc.text(`${index + 1}. ${Object.entries(row)
          .map(([key, value]) => `${key}: ${value}`)
          .join(" | ")}`);

        doc.moveDown(0.5);
      });
    }

    doc.end();
  });

module.exports.exportReport = async (req, res) => {
  try {
    const { reportType, format } = req.body;

    if (!["attendance", "leave", "expense", "tasks"].includes(reportType)) {
      return res.status(400).json({ message: "Invalid report type" });
    }

    if (!["pdf", "excel", "csv"].includes(format)) {
      return res.status(400).json({ message: "Invalid export format" });
    }

    const range = analyticsService.getRange(req.body);
    const data = await analyticsService.getReportData(reportType, range);
    const rows = getExportRows(reportType, data);

    const filename = `${reportType}_report_${Date.now()}`;
    let buffer;
    let contentType;
    let extension;

    if (format === "csv") {
      buffer = Buffer.from(makeCSV(rows), "utf8");
      contentType = "text/csv; charset=utf-8";
      extension = "csv";
    } else if (format === "excel") {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Analytics");

      if (rows.length) {
        worksheet.columns = Object.keys(rows[0]).map((key) => ({
          header: key,
          key,
          width: 24,
        }));

        rows.forEach((row) => worksheet.addRow(row));
        worksheet.getRow(1).font = { bold: true };
      }

      buffer = Buffer.from(await workbook.xlsx.writeBuffer());
      contentType =
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
      extension = "xlsx";
    } else {
      buffer = await makePDF(
        `${reportType.toUpperCase()} REPORT`,
        rows
      );
      contentType = "application/pdf";
      extension = "pdf";
    }

    res.setHeader("Content-Type", contentType);
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}.${extension}"`
    );

    return res.send(buffer);
  } catch (error) {
    sendError(res, error);
  }
};