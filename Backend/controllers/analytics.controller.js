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

// ========================================
// EXPORT DATA
// ========================================

const getExportRows = (reportType, data) => {
  if (reportType === "attendance") {
    return (data.trends || []).map((item) => ({
      Date: item.date,
      Day: item.day,
      "Attendance Percentage": `${item.value}%`,
      Present: item.present,
      "Total Employees": item.totalEmployees,
    }));
  }

  if (reportType === "leave") {
    return (data.data || []).map((item) => ({
      Month: item.month,
      "Approved Leave Days": item.value,
    }));
  }

  if (reportType === "expense") {
    return (data.expenseData || []).map((item) => ({
      Category: item.category,
      Amount: item.amount,
      Percentage: `${item.percentage}%`,
    }));
  }

  if (reportType === "tasks") {
    return (data.data || []).map((item) => ({
      Month: item.month,
      "Completion Percentage": `${item.value}%`,
      Completed: item.completed,
      "Total Tasks": item.total,
    }));
  }

  return [];
};

// ========================================
// CSV GENERATOR
// ========================================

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
// PROFESSIONAL HRMASTER PRO PDF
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
      alternate: "#F6F7FC",
      green: "#15803D",
    };

    const MARGIN = 35;

    const doc = new PDFDocument({
      size: "A4",
      layout: "portrait",
      margins: {
        top: 25,
        bottom: 38,
        left: MARGIN,
        right: MARGIN,
      },
      bufferPages: true,
      autoFirstPage: true,
      info: {
        Title: title,
        Author: "HRMaster Pro",
        Subject: "HRMS Analytics Report",
        Creator: "HRMaster Pro",
      },
    });

    const chunks = [];

    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    try {
      const PAGE_WIDTH = doc.page.width;
      const PAGE_HEIGHT = doc.page.height;
      const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

      const FOOTER_Y = PAGE_HEIGHT - 27;
      const BOTTOM_LIMIT = FOOTER_Y - 15;

      const headers = rows.length
        ? Object.keys(rows[0])
        : ["Information"];

      const reportName = String(title || "ANALYTICS REPORT")
        .toUpperCase();

      const generatedAt = new Date().toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });

      const totalRecords = rows.length;

      const summaryCards = [
        {
          label: "TOTAL RECORDS",
          value: totalRecords.toLocaleString("en-IN"),
          color: COLORS.purple,
          background: COLORS.lightPurple,
        },
        {
          label: "REPORT COLUMNS",
          value: String(headers.length),
          color: COLORS.blue,
          background: COLORS.lightBlue,
        },
        {
          label: "REPORT TYPE",
          value: reportName.replace(" REPORT", ""),
          color: COLORS.navy,
          background: COLORS.lavender,
        },
      ];

      // ------------------------------------
      // COLUMN WIDTHS
      // ------------------------------------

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
          (weight) => (weight / totalWeight) * CONTENT_WIDTH
        );
      };

      const columnWidths = calculateColumnWidths();

      // ------------------------------------
      // FIRST PAGE HEADER
      // ------------------------------------

      const drawFirstPageHeader = () => {
        doc
          .rect(0, 0, PAGE_WIDTH, 100)
          .fill(COLORS.navyDark);

        doc
          .save()
          .opacity(0.8)
          .circle(PAGE_WIDTH - 30, 12, 65)
          .fill(COLORS.violet)
          .restore();

        doc
          .save()
          .opacity(0.55)
          .roundedRect(PAGE_WIDTH - 180, 55, 145, 65, 18)
          .fill(COLORS.blue)
          .restore();

        doc
          .roundedRect(MARGIN, 22, 5, 30, 2)
          .fill(COLORS.purple);

        doc
          .font("Helvetica-Bold")
          .fontSize(22)
          .fillColor(COLORS.white)
          .text("HRMaster Pro", MARGIN + 15, 20);

        doc
          .font("Helvetica")
          .fontSize(7.5)
          .fillColor("#D8DEFF")
          .text(
            "HUMAN RESOURCE MANAGEMENT SYSTEM",
            MARGIN + 16,
            49
          );

        doc
          .font("Helvetica-Bold")
          .fontSize(14)
          .fillColor(COLORS.white)
          .text(reportName, MARGIN, 72, {
            width: 310,
            ellipsis: true,
          });

        doc
          .font("Helvetica-Bold")
          .fontSize(7)
          .fillColor("#D8DEFF")
          .text(
            "OFFICIAL ANALYTICS REPORT",
            PAGE_WIDTH - 205,
            26,
            {
              width: 170,
              align: "right",
            }
          );

        doc
          .font("Helvetica")
          .fontSize(8)
          .fillColor(COLORS.white)
          .text(
            `Generated: ${generatedAt}`,
            PAGE_WIDTH - 205,
            44,
            {
              width: 170,
              align: "right",
            }
          );

        doc
          .font("Helvetica")
          .fontSize(7)
          .fillColor("#D8DEFF")
          .text(
            "CONFIDENTIAL DOCUMENT",
            PAGE_WIDTH - 205,
            61,
            {
              width: 170,
              align: "right",
            }
          );

        // Information strip
        doc
          .roundedRect(MARGIN, 113, CONTENT_WIDTH, 32, 6)
          .fill(COLORS.background);

        doc
          .font("Helvetica-Bold")
          .fontSize(8)
          .fillColor(COLORS.navy)
          .text("REPORT INFORMATION", MARGIN + 12, 125);

        doc
          .font("Helvetica")
          .fontSize(7.5)
          .fillColor(COLORS.muted)
          .text(
            "Generated using HRMaster Pro Analytics",
            MARGIN + 125,
            125
          );

        // Overview
        doc
          .font("Helvetica-Bold")
          .fontSize(11)
          .fillColor(COLORS.text)
          .text("REPORT OVERVIEW", MARGIN, 160);

        doc
          .font("Helvetica")
          .fontSize(7.5)
          .fillColor(COLORS.muted)
          .text(
            "A quick summary of the exported report",
            MARGIN,
            176
          );

        // Summary cards
        const gap = 9;
        const cardWidth = (CONTENT_WIDTH - gap * 2) / 3;
        const cardY = 193;
        const cardHeight = 58;

        summaryCards.forEach((card, index) => {
          const x = MARGIN + index * (cardWidth + gap);

          doc
            .roundedRect(x, cardY, cardWidth, cardHeight, 7)
            .fillAndStroke(card.background, COLORS.border);

          doc
            .roundedRect(x, cardY, 4, cardHeight, 2)
            .fill(card.color);

          doc
            .font("Helvetica-Bold")
            .fontSize(7)
            .fillColor(COLORS.muted)
            .text(card.label, x + 11, cardY + 10, {
              width: cardWidth - 20,
              ellipsis: true,
            });

          doc
            .font("Helvetica-Bold")
            .fontSize(card.value.length > 16 ? 10 : 15)
            .fillColor(card.color)
            .text(card.value, x + 11, cardY + 29, {
              width: cardWidth - 20,
              ellipsis: true,
            });
        });

        // Detailed report heading
        doc
          .font("Helvetica-Bold")
          .fontSize(10)
          .fillColor(COLORS.text)
          .text("DETAILED REPORT DATA", MARGIN, 270);

        doc
          .font("Helvetica")
          .fontSize(7.5)
          .fillColor(COLORS.muted)
          .text(
            "Complete records and report breakdown",
            MARGIN,
            285
          );

        doc
          .roundedRect(MARGIN, 300, 42, 3, 2)
          .fill(COLORS.purple);

        doc.y = 313;
      };

      // ------------------------------------
      // CONTINUATION HEADER
      // ------------------------------------

      const drawContinuationHeader = () => {
        doc
          .rect(0, 0, PAGE_WIDTH, 65)
          .fill(COLORS.navyDark);

        doc
          .font("Helvetica-Bold")
          .fontSize(15)
          .fillColor(COLORS.white)
          .text("HRMaster Pro", MARGIN, 18);

        doc
          .font("Helvetica-Bold")
          .fontSize(8)
          .fillColor("#D8DEFF")
          .text(
            `${reportName} - CONTINUED`,
            PAGE_WIDTH - 260,
            22,
            {
              width: 225,
              align: "right",
            }
          );

        doc
          .font("Helvetica")
          .fontSize(7)
          .fillColor("#D8DEFF")
          .text("CONFIDENTIAL HRMS REPORT", MARGIN, 42);

        doc.y = 80;
      };

      // ------------------------------------
      // TABLE HEADER
      // ------------------------------------

      const drawTableHeader = () => {
        const headerHeight = 32;
        const headerY = doc.y;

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
            .fontSize(7)
            .fillColor(COLORS.white)
            .text(
              String(header).toUpperCase(),
              currentX + 6,
              headerY + 11,
              {
                width: Math.max(1, width - 12),
                height: 12,
                ellipsis: true,
              }
            );

          if (index > 0) {
            doc
              .moveTo(currentX, headerY + 6)
              .lineTo(currentX, headerY + headerHeight - 6)
              .lineWidth(0.5)
              .strokeColor("#52649B")
              .stroke();
          }

          currentX += width;
        });

        doc.y = headerY + headerHeight;
      };

      // ------------------------------------
      // ADD PAGE WHEN REQUIRED
      // ------------------------------------

      const addContinuationPage = () => {
        doc.addPage();
        drawContinuationHeader();
        drawTableHeader();
      };

      // ------------------------------------
      // TABLE ROW
      // ------------------------------------

      const drawTableRow = (row, rowIndex) => {
        const cellPadding = 7;
        const fontSize = 8;

        const values = headers.map((header) =>
          String(row[header] ?? "-")
        );

        // Calculate actual row height
        const cellHeights = values.map((value, index) => {
          return doc.heightOfString(value, {
            width: Math.max(
              1,
              columnWidths[index] - cellPadding * 2
            ),
            font: "Helvetica",
            fontSize,
            lineGap: 1.5,
          });
        });

        const rowHeight = Math.max(
          29,
          Math.max(...cellHeights) + cellPadding * 2
        );

        // Pehle check karo current page me jagah hai ya nahi;
        // nahi hai tabhi next page add karo
        const availableHeight = BOTTOM_LIMIT - doc.y;

        if (rowHeight > availableHeight && doc.y > 120) {
          addContinuationPage();
        }

        const rowY = doc.y;

        // Background
        doc
          .rect(MARGIN, rowY, CONTENT_WIDTH, rowHeight)
          .fill(
            rowIndex % 2 === 0
              ? COLORS.alternate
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

          if (index > 0) {
            doc
              .moveTo(currentX, rowY)
              .lineTo(currentX, rowY + rowHeight)
              .lineWidth(0.4)
              .strokeColor(COLORS.border)
              .stroke();
          }

          let textColor = COLORS.text;

          if (header === "Amount") {
            textColor = COLORS.green;
          } else if (
            header.toLowerCase().includes("percentage")
          ) {
            textColor = COLORS.blue;
          }

          doc
            .font(
              header === "Amount" ||
                header.toLowerCase().includes("percentage")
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
                width: Math.max(1, width - cellPadding * 2),
                height: Math.max(1, rowHeight - cellPadding * 2),
                lineGap: 1.5,
                ellipsis: true,
              }
            );

          currentX += width;
        });

        doc.y = rowY + rowHeight;
      };

      // ------------------------------------
      // EMPTY REPORT
      // ------------------------------------

      const drawEmptyState = () => {
        const emptyHeight = 65;

        if (doc.y + emptyHeight > BOTTOM_LIMIT) {
          addContinuationPage();
        }

        const emptyY = doc.y + 5;

        doc
          .roundedRect(
            MARGIN,
            emptyY,
            CONTENT_WIDTH,
            emptyHeight,
            7
          )
          .fillAndStroke(COLORS.background, COLORS.border);

        doc
          .font("Helvetica-Bold")
          .fontSize(11)
          .fillColor(COLORS.navy)
          .text(
            "No Data Available",
            MARGIN + 10,
            emptyY + 18,
            {
              width: CONTENT_WIDTH - 20,
              align: "center",
            }
          );

        doc
          .font("Helvetica")
          .fontSize(8)
          .fillColor(COLORS.muted)
          .text(
            "There are no records available for this report period.",
            MARGIN + 10,
            emptyY + 38,
            {
              width: CONTENT_WIDTH - 20,
              align: "center",
            }
          );

        doc.y = emptyY + emptyHeight;
      };

      // ------------------------------------
      // FOOTERS (FIXED: NO EXTRA BLANK PAGES)
      // ------------------------------------

      const drawFooters = () => {
        const pageRange = doc.bufferedPageRange();

        for (
          let pageIndex = pageRange.start;
          pageIndex < pageRange.start + pageRange.count;
          pageIndex++
        ) {
          doc.switchToPage(pageIndex);

          const oldBottomMargin = doc.page.margins.bottom;
          doc.page.margins.bottom = 0;

          doc
            .moveTo(MARGIN, FOOTER_Y - 7)
            .lineTo(PAGE_WIDTH - MARGIN, FOOTER_Y - 7)
            .lineWidth(0.6)
            .strokeColor(COLORS.border)
            .stroke();

          doc
            .font("Helvetica-Bold")
            .fontSize(7)
            .fillColor(COLORS.navy)
            .text("HRMaster Pro", MARGIN, FOOTER_Y, {
              lineBreak: false,
            });

          doc
            .font("Helvetica")
            .fontSize(7)
            .fillColor(COLORS.muted)
            .text(
              " | Human Resource Management System",
              MARGIN + 57,
              FOOTER_Y,
              {
                lineBreak: false,
              }
            );

          doc
            .font("Helvetica-Bold")
            .fontSize(7)
            .fillColor(COLORS.purple)
            .text(
              `PAGE ${pageIndex + 1} OF ${pageRange.count}`,
              PAGE_WIDTH - MARGIN - 90,
              FOOTER_Y,
              {
                width: 90,
                align: "right",
                lineBreak: false,
              }
            );

          doc.page.margins.bottom = oldBottomMargin;
        }
      };

      // ------------------------------------
      // GENERATE PDF
      // ------------------------------------

      drawFirstPageHeader();
      drawTableHeader();

      if (!rows.length) {
        drawEmptyState();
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
      return res.status(400).json({
        message: "Invalid report type",
      });
    }

    if (!["pdf", "excel", "csv"].includes(format)) {
      return res.status(400).json({
        message: "Invalid export format",
      });
    }

    const range = analyticsService.getRange(req.body);

    const data = await analyticsService.getReportData(
      reportType,
      range
    );

    const rows = getExportRows(reportType, data);

    const filename = `${reportType}_report_${Date.now()}`;

    let buffer;
    let contentType;
    let extension;

    // ------------------------------------
    // CSV EXPORT
    // ------------------------------------

    if (format === "csv") {
      buffer = Buffer.from(makeCSV(rows), "utf8");

      contentType = "text/csv; charset=utf-8";
      extension = "csv";

    // ------------------------------------
    // EXCEL EXPORT
    // ------------------------------------

    } else if (format === "excel") {
      const workbook = new ExcelJS.Workbook();

      workbook.creator = "HRMaster Pro";
      workbook.subject = "Analytics Report";
      workbook.title = `${reportType.toUpperCase()} Report`;
      workbook.company = "HRMaster Pro";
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

      const headers = rows.length
        ? Object.keys(rows[0])
        : ["Information"];

      const totalColumns = headers.length;

      worksheet.columns = headers.map((header) => ({
        key: header,
        width: Math.max(
          18,
          Math.min(
            32,
            Math.max(
              header.length + 5,
              ...rows.map((row) =>
                String(row[header] ?? "").length + 4
              )
            )
          )
        ),
      }));

      // Title
      worksheet.mergeCells(1, 1, 1, totalColumns);

      const titleCell = worksheet.getCell(1, 1);

      titleCell.value = `HRMaster Pro | ${reportTitle}`;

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

      subtitle.value =
        "Human Resource Management | Analytics Report";

      subtitle.font = {
        name: "Arial",
        size: 11,
        italic: true,
        color: { argb: "FF64748B" },
      };

      subtitle.alignment = {
        horizontal: "center",
      };

      worksheet.getRow(2).height = 25;

      // Report period
      worksheet.mergeCells(3, 1, 3, totalColumns);

      const periodCell = worksheet.getCell(3, 1);

      periodCell.value =
        `Report Period: ${range.startKey} to ${range.endKey} | Generated: ${new Date().toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
        })}`;

      periodCell.font = {
        name: "Arial",
        size: 10,
        color: { argb: "FF475569" },
      };

      periodCell.alignment = {
        horizontal: "center",
      };

      worksheet.getRow(3).height = 24;
      worksheet.getRow(4).height = 10;

      if (rows.length) {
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
            top: {
              style: "thin",
              color: { argb: "FF1D4ED8" },
            },
            bottom: {
              style: "medium",
              color: { argb: "FF1D4ED8" },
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
        });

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
                argb: index % 2 === 0
                  ? "FFF1F5F9"
                  : "FFFFFFFF",
              },
            };

            cell.alignment = {
              vertical: "middle",
              horizontal:
                typeof cell.value === "number"
                  ? "right"
                  : "center",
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

        emptyCell.value =
          "No data available for this report period.";

        emptyCell.font = {
          name: "Arial",
          size: 12,
          italic: true,
          color: { argb: "FF64748B" },
        };

        emptyCell.alignment = {
          horizontal: "center",
        };

        worksheet.getRow(5).height = 35;
      }

      // Print settings
      const lastColumn = (number) => {
        let result = "";

        while (number > 0) {
          const remainder = (number - 1) % 26;
          result = String.fromCharCode(65 + remainder) + result;
          number = Math.floor((number - 1) / 26);
        }

        return result;
      };

      worksheet.pageSetup.printArea =
        `A1:${lastColumn(totalColumns)}${worksheet.rowCount}`;

      worksheet.pageSetup.horizontalCentered = true;

      buffer = Buffer.from(await workbook.xlsx.writeBuffer());

      contentType =
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

      extension = "xlsx";

    // ------------------------------------
    // PDF EXPORT
    // ------------------------------------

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