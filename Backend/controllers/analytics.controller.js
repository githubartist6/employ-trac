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
    } 
} else if (format === "excel") {
  const workbook = new ExcelJS.Workbook();

  workbook.creator = "EmployTrac";
  workbook.subject = "Analytics Report";
  workbook.title = `${reportType.toUpperCase()} Report`;
  workbook.company = "EmployTrac";
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet("Analytics", {
    views: [
      {
        state: "frozen",
        ySplit: 5,
        showGridLines: false,
      },
    ],
    properties: {
      defaultRowHeight: 22,
    },
    pageSetup: {
      paperSize: 9,
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: {
        left: 0.25,
        right: 0.25,
        top: 0.5,
        bottom: 0.5,
        header: 0.2,
        footer: 0.2,
      },
    },
  });

  const reportTitle = `${reportType.toUpperCase()} REPORT`;
  const totalColumns = rows.length
    ? Object.keys(rows[0]).length
    : 3;

  // Column definitions
  const headers = rows.length
    ? Object.keys(rows[0])
    : ["Information"];

  worksheet.columns = headers.map((header) => ({
    key: header,
    width: Math.max(
      18,
      Math.min(
        32,
        Math.max(
          header.length + 5,
          ...rows.map((row) => String(row[header] ?? "").length + 4)
        )
      )
    ),
  }));

  // Title
  worksheet.mergeCells(1, 1, 1, totalColumns);

  const titleCell = worksheet.getCell(1, 1);
  titleCell.value = `EMPLOYTRAC  |  ${reportTitle}`;
  titleCell.font = {
    name: "Arial",
    size: 18,
    bold: true,
    color: { argb: "FFFFFFFF" },
  };
  titleCell.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1E3A8A" },
  };
  titleCell.alignment = {
    horizontal: "center",
    vertical: "middle",
  };
  worksheet.getRow(1).height = 42;

  // Subtitle
  worksheet.mergeCells(2, 1, 2, totalColumns);

  const subtitle = worksheet.getCell(2, 1);
  subtitle.value = "Human Resource Management | Analytics Report";
  subtitle.font = {
    name: "Arial",
    size: 11,
    italic: true,
    color: { argb: "FF64748B" },
  };
  subtitle.alignment = { horizontal: "center" };
  worksheet.getRow(2).height = 25;

  // Report period
  worksheet.mergeCells(3, 1, 3, totalColumns);

  const periodCell = worksheet.getCell(3, 1);
  periodCell.value = `Report Period: ${range.startKey} to ${range.endKey}  |  Generated: ${new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
  })}`;
  periodCell.font = {
    name: "Arial",
    size: 10,
    color: { argb: "FF475569" },
  };
  periodCell.alignment = { horizontal: "center" };
  worksheet.getRow(3).height = 24;

  // Spacing
  worksheet.getRow(4).height = 10;

  if (rows.length) {
    // Table header
    const headerRow = worksheet.addRow(headers);
    headerRow.height = 32;

    headerRow.eachCell((cell) => {
      cell.font = {
        name: "Arial",
        size: 10,
        bold: true,
        color: { argb: "FFFFFFFF" },
      };

      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF2563EB" },
      };

      cell.alignment = {
        horizontal: "center",
        vertical: "middle",
        wrapText: true,
      };

      cell.border = {
        top: { style: "thin", color: { argb: "FF1D4ED8" } },
        bottom: { style: "medium", color: { argb: "FF1D4ED8" } },
        left: { style: "thin", color: { argb: "FFE2E8F0" } },
        right: { style: "thin", color: { argb: "FFE2E8F0" } },
      };
    });

    // Data rows
    rows.forEach((row, index) => {
      const dataRow = worksheet.addRow(row);
      dataRow.height = 26;

      dataRow.eachCell((cell, colNumber) => {
        cell.font = {
          name: "Arial",
          size: 10,
          color: { argb: "FF334155" },
        };

        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: {
            argb: index % 2 === 0 ? "FFF1F5F9" : "FFFFFFFF",
          },
        };

        cell.alignment = {
          vertical: "middle",
          horizontal: typeof cell.value === "number" ? "right" : "center",
          wrapText: true,
        };

        cell.border = {
          bottom: {
            style: "thin",
            color: { argb: "FFE2E8F0" },
          },
          left: {
            style: "thin",
            color: { argb: "FFE2E8F0" },
          },
          right: {
            style: "thin",
            color: { argb: "FFE2E8F0" },
          },
        };

        const header = headers[colNumber - 1];

        // Currency formatting
        if (header === "Amount") {
          cell.numFmt = '"₹"#,##0.00';
          cell.font = {
            name: "Arial",
            size: 10,
            bold: true,
            color: { argb: "FF15803D" },
          };
        }

        // Percentage formatting
        if (
          header.includes("Percentage") ||
          header === "Attendance Percentage" ||
          header === "Percentage"
        ) {
          cell.font = {
            name: "Arial",
            size: 10,
            bold: true,
            color: { argb: "FF1D4ED8" },
          };
        }
      });
    });

    // Enable filters
    worksheet.autoFilter = {
      from: {
        row: 5,
        column: 1,
      },
      to: {
        row: 5,
        column: totalColumns,
      },
    };
  } else {
    worksheet.mergeCells(5, 1, 5, totalColumns);

    const emptyCell = worksheet.getCell(5, 1);
    emptyCell.value = "No data available for this report period.";
    emptyCell.font = {
      name: "Arial",
      size: 12,
      italic: true,
      color: { argb: "FF64748B" },
    };
    emptyCell.alignment = { horizontal: "center" };
    worksheet.getRow(5).height = 35;
  }

  // Print settings
  worksheet.pageSetup.printArea = `A1:${String.fromCharCode(64 + totalColumns)}${worksheet.rowCount}`;
  worksheet.pageSetup.horizontalCentered = true;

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