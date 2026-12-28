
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
      Percentage: `${item.percentage}%`,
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

// ========================================
// PROFESSIONAL EMPLOYTRAC PDF GENERATOR
// ========================================

const makePDF = (title, rows) =>
  new Promise((resolve, reject) => {
    const COLORS = {
      navy: "#263B80",
      navyDark: "#192B63",
      purple: "#7B61FF",
      violet: "#5B3BFF",
      blue: "#4F6BED",
      lavender: "#EEF0FF",
      background: "#F7F8FD",
      lightBlue: "#EEF4FF",
      lightPurple: "#F3EFFF",
      white: "#FFFFFF",
      text: "#263247",
      muted: "#718096",
      border: "#E2E8F0",
      rowAlternate: "#F6F7FC",
      green: "#15803D",
      greenLight: "#EAF7EF",
      orange: "#D97706",
      orangeLight: "#FFF7E8",
    };

    const doc = new PDFDocument({
      size: "A4",
      layout: "landscape",
      margins: {
        top: 35,
        bottom: 42,
        left: 38,
        right: 38,
      },
      bufferPages: true,
      info: {
        Title: title,
        Author: "EmployTrac",
        Subject: "HRMS Analytics Report",
        Creator: "EmployTrac HRMS",
      },
    });

    const chunks = [];

    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const PAGE_WIDTH = doc.page.width;
    const PAGE_HEIGHT = doc.page.height;

    const MARGIN = 38;
    const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
    const FOOTER_Y = PAGE_HEIGHT - 30;

    const headers = rows.length
      ? Object.keys(rows[0])
      : ["Information"];

    const generatedAt = new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

    const reportName = String(title || "ANALYTICS REPORT").toUpperCase();

    // ========================================
    // SUMMARY DATA
    // ========================================

    const totalRecords = rows.length;

    const numericColumns = headers.filter((header) => {
      return rows.some((row) => {
        const value = row[header];

        return (
          typeof value === "number" &&
          Number.isFinite(value)
        );
      });
    });

    const totalNumeric = numericColumns.reduce((total, header) => {
      return total + rows.reduce((sum, row) => {
        const value = Number(row[header]);

        return sum + (
          Number.isFinite(value) ? value : 0
        );
      }, 0);
    }, 0);

    const summaryCards = [
      {
        label: "TOTAL RECORDS",
        value: totalRecords.toLocaleString("en-IN"),
        color: COLORS.purple,
        background: COLORS.lightPurple,
      },
      {
        label: "REPORT COLUMNS",
        value: headers.length.toString(),
        color: COLORS.blue,
        background: COLORS.lightBlue,
      },
      {
        label: "REPORT TYPE",
        value: reportName.replace(" REPORT", ""),
        color: COLORS.green,
        background: COLORS.greenLight,
      },
    ];

    // ========================================
    // FIRST PAGE HEADER
    // ========================================

    const drawFirstPageHeader = () => {
      // Main background
      doc
        .rect(0, 0, PAGE_WIDTH, 116)
        .fill(COLORS.navyDark);

      // Decorative color blocks
      doc
        .save()
        .opacity(0.9)
        .roundedRect(PAGE_WIDTH - 210, -45, 190, 160, 30)
        .fill(COLORS.violet)
        .restore();

      doc
        .save()
        .opacity(0.55)
        .circle(PAGE_WIDTH - 45, 20, 70)
        .fill(COLORS.purple)
        .restore();

      doc
        .save()
        .opacity(0.7)
        .roundedRect(PAGE_WIDTH - 300, 88, 110, 55, 16)
        .fill(COLORS.blue)
        .restore();

      // Brand accent
      doc
        .roundedRect(MARGIN, 22, 5, 31, 2)
        .fill(COLORS.purple);

      // Brand
      doc
        .font("Helvetica-Bold")
        .fontSize(23)
        .fillColor(COLORS.white)
        .text("HRMaster Pro", MARGIN + 15, 22);

      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor("#D8DEFF")
        .text(
          "HUMAN RESOURCE MANAGEMENT SYSTEM",
          MARGIN + 16,
          52
        );

      // Report title
      doc
        .font("Helvetica-Bold")
        .fontSize(17)
        .fillColor(COLORS.white)
        .text(reportName, MARGIN, 78, {
          width: 420,
          ellipsis: true,
        });

      // Right side information
      doc
        .font("Helvetica-Bold")
        .fontSize(8)
        .fillColor("#E0E7FF")
        .text(
          "OFFICIAL ANALYTICS REPORT",
          PAGE_WIDTH - 240,
          28,
          {
            width: 200,
            align: "right",
          }
        );

      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor(COLORS.white)
        .text(
          `Generated: ${generatedAt}`,
          PAGE_WIDTH - 240,
          48,
          {
            width: 200,
            align: "right",
          }
        );

      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor("#D8DEFF")
        .text(
          "CONFIDENTIAL DOCUMENT",
          PAGE_WIDTH - 240,
          66,
          {
            width: 200,
            align: "right",
          }
        );

      // Report information strip
      doc
        .roundedRect(
          MARGIN,
          130,
          CONTENT_WIDTH,
          36,
          7
        )
        .fill(COLORS.background);

      doc
        .font("Helvetica-Bold")
        .fontSize(8)
        .fillColor(COLORS.navy)
        .text("REPORT INFORMATION", MARGIN + 13, 141);

      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor(COLORS.muted)
        .text(
          "Generated using EmployTrac HRMS Analytics",
          MARGIN + 125,
          141
        );

      // Overview title
      doc
        .font("Helvetica-Bold")
        .fontSize(12)
        .fillColor(COLORS.text)
        .text("REPORT OVERVIEW", MARGIN, 184);

      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor(COLORS.muted)
        .text(
          "A quick summary of the exported report",
          MARGIN,
          201
        );

      // Summary cards
      const gap = 13;
      const cardWidth =
        (CONTENT_WIDTH - gap * 2) / 3;

      const cardY = 221;
      const cardHeight = 67;

      summaryCards.forEach((card, index) => {
        const x = MARGIN + index * (cardWidth + gap);

        // Card shadow-like background
        doc
          .roundedRect(
            x,
            cardY,
            cardWidth,
            cardHeight,
            8
          )
          .fillAndStroke(
            card.background,
            COLORS.border
          );

        // Accent strip
        doc
          .roundedRect(
            x,
            cardY,
            5,
            cardHeight,
            2
          )
          .fill(card.color);

        // Label
        doc
          .font("Helvetica-Bold")
          .fontSize(8)
          .fillColor(COLORS.muted)
          .text(
            card.label,
            x + 15,
            cardY + 12,
            {
              width: cardWidth - 28,
              ellipsis: true,
            }
          );

        // Value
        doc
          .font("Helvetica-Bold")
          .fontSize(
            card.value.length > 20 ? 12 : 17
          )
          .fillColor(card.color)
          .text(
            card.value,
            x + 15,
            cardY + 33,
            {
              width: cardWidth - 28,
              ellipsis: true,
            }
          );
      });

      // Detailed data heading
      doc
        .font("Helvetica-Bold")
        .fontSize(12)
        .fillColor(COLORS.text)
        .text("DETAILED REPORT DATA", MARGIN, 311);

      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor(COLORS.muted)
        .text(
          "Complete records and report breakdown",
          MARGIN,
          328
        );

      // Accent underline
      doc
        .roundedRect(MARGIN, 345, 48, 3, 2)
        .fill(COLORS.purple);
    };

    // ========================================
    // CONTINUATION PAGE HEADER
    // ========================================

    const drawContinuationHeader = () => {
      doc
        .rect(0, 0, PAGE_WIDTH, 75)
        .fill(COLORS.navyDark);

      doc
        .font("Helvetica-Bold")
        .fontSize(15)
        .fillColor(COLORS.white)
        .text("EMPLOYTRAC", MARGIN, 22);

      doc
        .font("Helvetica-Bold")
        .fontSize(10)
        .fillColor("#D8DEFF")
        .text(
          `${reportName} - CONTINUED`,
          PAGE_WIDTH - 310,
          25,
          {
            width: 270,
            align: "right",
          }
        );

      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor("#D8DEFF")
        .text(
          "CONFIDENTIAL HRMS REPORT",
          MARGIN,
          47
        );

      doc.y = 92;
    };

    // ========================================
    // DYNAMIC COLUMN WIDTHS
    // ========================================

    const calculateColumnWidths = () => {
      const weights = headers.map((header) => {
        let longest = String(header).length;

        rows.slice(0, 30).forEach((row) => {
          longest = Math.max(
            longest,
            String(row[header] ?? "").length
          );
        });

        return Math.max(10, Math.min(longest, 28));
      });

      const totalWeight = weights.reduce(
        (sum, value) => sum + value,
        0
      );

      return weights.map(
        (weight) =>
          (weight / totalWeight) * CONTENT_WIDTH
      );
    };

    const columnWidths = calculateColumnWidths();

    // ========================================
    // TABLE HEADER
    // ========================================

    const drawTableHeader = () => {
      const headerHeight = 35;
      const headerY = doc.y;

      // Main table header background
      doc
        .roundedRect(
          MARGIN,
          headerY,
          CONTENT_WIDTH,
          headerHeight,
          5
        )
        .fill(COLORS.navy);

      let currentX = MARGIN;

      headers.forEach((header, index) => {
        const width = columnWidths[index];

        doc
          .font("Helvetica-Bold")
          .fontSize(8)
          .fillColor(COLORS.white)
          .text(
            String(header).toUpperCase(),
            currentX + 8,
            headerY + 12,
            {
              width: width - 16,
              height: 15,
              ellipsis: true,
            }
          );

        if (index > 0) {
          doc
            .moveTo(currentX, headerY + 7)
            .lineTo(currentX, headerY + headerHeight - 7)
            .lineWidth(0.5)
            .strokeColor("#52649B")
            .stroke();
        }

        currentX += width;
      });

      doc.y = headerY + headerHeight;
    };

    // ========================================
    // TABLE ROW
    // ========================================

    const drawTableRow = (row, rowIndex) => {
      const cellPadding = 8;
      const fontSize = 8.5;

      const values = headers.map((header) =>
        String(row[header] ?? "-")
      );

      // Calculate dynamic row height
      const cellHeights = values.map((value, index) => {
        return doc.heightOfString(value, {
          width: columnWidths[index] - cellPadding * 2,
          font: "Helvetica",
          fontSize,
          lineGap: 2,
        });
      });

      const rowHeight = Math.max(
        32,
        Math.max(...cellHeights) + cellPadding * 2
      );

      // Page break before row
      if (doc.y + rowHeight > FOOTER_Y - 15) {
        doc.addPage();

        drawContinuationHeader();
        drawTableHeader();
      }

      const rowY = doc.y;

      // Alternate row backgrounds
      doc
        .rect(
          MARGIN,
          rowY,
          CONTENT_WIDTH,
          rowHeight
        )
        .fill(
          rowIndex % 2 === 0
            ? COLORS.rowAlternate
            : COLORS.white
        );

      // Bottom border
      doc
        .moveTo(MARGIN, rowY + rowHeight)
        .lineTo(MARGIN + CONTENT_WIDTH, rowY + rowHeight)
        .lineWidth(0.5)
        .strokeColor(COLORS.border)
        .stroke();

      let currentX = MARGIN;

      values.forEach((value, index) => {
        const width = columnWidths[index];
        const header = headers[index];

        const isAmount = header === "Amount";
        const isPercentage = header
          .toLowerCase()
          .includes("percentage");

        // Vertical separators
        if (index > 0) {
          doc
            .moveTo(currentX, rowY)
            .lineTo(currentX, rowY + rowHeight)
            .lineWidth(0.4)
            .strokeColor(COLORS.border)
            .stroke();
        }

        // Highlight values according to column type
        let textColor = COLORS.text;

        if (isAmount) {
          textColor = COLORS.green;
        } else if (isPercentage) {
          textColor = COLORS.blue;
        }

        doc
          .font(
            isAmount || isPercentage
              ? "Helvetica-Bold"
              : "Helvetica"
          )
          .fontSize(fontSize)
          .fillColor(textColor)
          .text(
            value,
            currentX + cellPadding,
            rowY + cellPadding,
            {
              width: width - cellPadding * 2,
              height: rowHeight - cellPadding,
              lineGap: 2,
            }
          );

        currentX += width;
      });

      doc.y = rowY + rowHeight;
    };

    // ========================================
    // FOOTER
    // ========================================

    const drawFooters = () => {
      const pageRange = doc.bufferedPageRange();

      for (
        let pageIndex = pageRange.start;
        pageIndex < pageRange.start + pageRange.count;
        pageIndex++
      ) {
        doc.switchToPage(pageIndex);

        doc
          .moveTo(MARGIN, FOOTER_Y - 8)
          .lineTo(PAGE_WIDTH - MARGIN, FOOTER_Y - 8)
          .lineWidth(0.7)
          .strokeColor(COLORS.border)
          .stroke();

        // Left footer
        doc
          .font("Helvetica-Bold")
          .fontSize(8)
          .fillColor(COLORS.navy)
          .text(
            "EMPLOYTRAC",
            MARGIN,
            FOOTER_Y
          );

        doc
          .font("Helvetica")
          .fontSize(8)
          .fillColor(COLORS.muted)
          .text(
            "  |  Human Resource Management System",
            MARGIN + 65,
            FOOTER_Y
          );

        // Right footer
        doc
          .font("Helvetica-Bold")
          .fontSize(8)
          .fillColor(COLORS.purple)
          .text(
            `PAGE ${pageIndex + 1} OF ${pageRange.count}`,
            PAGE_WIDTH - MARGIN - 100,
            FOOTER_Y,
            {
              width: 100,
              align: "right",
            }
          );
      }
    };

    // ========================================
    // GENERATE PDF
    // ========================================

    try {
      drawFirstPageHeader();

      // First page table position
      doc.y = 357;

      drawTableHeader();

      if (!rows.length) {
        const emptyY = doc.y;

        doc
          .roundedRect(
            MARGIN,
            emptyY,
            CONTENT_WIDTH,
            75,
            7
          )
          .fillAndStroke(
            COLORS.background,
            COLORS.border
          );

        doc
          .font("Helvetica-Bold")
          .fontSize(11)
          .fillColor(COLORS.navy)
          .text(
            "No Data Available",
            MARGIN + 10,
            emptyY + 22,
            {
              width: CONTENT_WIDTH - 20,
              align: "center",
            }
          );

        doc
          .font("Helvetica")
          .fontSize(9)
          .fillColor(COLORS.muted)
          .text(
            "There are no records available for this report.",
            MARGIN + 10,
            emptyY + 43,
            {
              width: CONTENT_WIDTH - 20,
              align: "center",
            }
          );
      } else {
        rows.forEach((row, index) => {
          drawTableRow(row, index);
        });
      }

      drawFooters();

      doc.end();
    } catch (error) {
      reject(error);
    }
  });

// ========================================
// EXPORT REPORT
// ========================================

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

      titleCell.value = `HRMasterPro  |  ${reportTitle}`;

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

            if (header === "Amount") {
              cell.numFmt = '"₹"#,##0.00';

              cell.font = {
                name: "Arial",
                size: 10,
                bold: true,
                color: { argb: "FF15803D" },
              };
            }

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
      worksheet.pageSetup.printArea =
        `A1:${String.fromCharCode(64 + totalColumns)}${worksheet.rowCount}`;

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
