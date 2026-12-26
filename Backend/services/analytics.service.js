const attendanceModel = require("../models/attendance.model");
const leaveModel = require("../models/leave.model");
const reimburseModel = require("../models/reimburse.model");
const taskModel = require("../models/task.model");
const dailyReportModel = require("../models/daily.report.model");
const employeeModel = require("../models/employee.model");

const TIME_ZONE = "Asia/Kolkata";
const DAY_MS = 24 * 60 * 60 * 1000;

const getISTDateKey = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = {};
  parts.forEach((part) => {
    values[part.type] = part.value;
  });

  return `${values.year}-${values.month}-${values.day}`;
};

const shiftDateKey = (key, days) => {
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));

  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, "0"),
    String(date.getUTCDate()).padStart(2, "0"),
  ].join("-");
};

const getISTStart = (key) => new Date(`${key}T00:00:00+05:30`);

const getRange = (query = {}) => {
  const today = getISTDateKey();

  let startKey;
  let endKey = today;

  if (query.range === "custom") {
    startKey = query.startDate;
    endKey = query.endDate;

    const validDate = (value) =>
      typeof value === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(value) &&
      !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

    if (!validDate(startKey) || !validDate(endKey)) {
      throw new Error("Valid startDate and endDate are required for custom range");
    }

    if (startKey > endKey) {
      throw new Error("Start date cannot be after end date");
    }

    const days =
      (Date.parse(`${endKey}T00:00:00Z`) -
        Date.parse(`${startKey}T00:00:00Z`)) /
      DAY_MS;

    if (days > 365) {
      throw new Error("Custom date range cannot exceed 366 days");
    }
  } else {
    const rangeDays = {
      last_week: 7,
      last_month: 30,
      last_quarter: 90,
    };

    const days = rangeDays[query.range] || 30;
    startKey = shiftDateKey(today, -(days - 1));
  }

  return {
    startKey,
    endKey,
    start: getISTStart(startKey),
    end: getISTStart(shiftDateKey(endKey, 1)),
  };
};

const getMonthKey = (date) => {
  const parts = getISTDateKey(date).split("-");
  return `${parts[0]}-${parts[1]}`;
};

const getMonthLabel = (key) => {
  const [year, month] = key.split("-").map(Number);

  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(
    "en-US",
    {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }
  );
};

const getMonthlyBuckets = (range) => {
  const buckets = {};

  let current = `${range.startKey.slice(0, 7)}-01`;
  const lastMonth = range.endKey.slice(0, 7);

  while (current.slice(0, 7) <= lastMonth) {
    const key = current.slice(0, 7);

    buckets[key] = {
      month: getMonthLabel(key),
      value: 0,
      total: 0,
      completed: 0,
    };

    const [year, month] = key.split("-").map(Number);
    const nextMonth = new Date(Date.UTC(year, month, 1));

    current = [
      nextMonth.getUTCFullYear(),
      String(nextMonth.getUTCMonth() + 1).padStart(2, "0"),
      "01",
    ].join("-");
  }

  return buckets;
};

// Attendance: all 7 days, unique employee per day.
const getAttendanceTrends = async (range) => {
  const [records, totalEmployees] = await Promise.all([
    attendanceModel.find({
      date: { $gte: range.start, $lt: range.end },
    }).select("employee date status"),

    employeeModel.countDocuments(),
  ]);

  const dailyAttendance = {};

  records.forEach((record) => {
    const key = getISTDateKey(record.date);
    const employeeId = record.employee?.toString();

    if (!employeeId) return;

    if (!dailyAttendance[key]) {
      dailyAttendance[key] = new Map();
    }

    let weight = 0;

    if (record.status === "present" || record.status === "late") {
      weight = 1;
    } else if (record.status === "half-day") {
      weight = 0.5;
    }

    const previousWeight = dailyAttendance[key].get(employeeId) || 0;

    // Multiple records for the same employee/day count only once.
    dailyAttendance[key].set(
      employeeId,
      Math.max(previousWeight, weight)
    );
  });

  const trends = [];

  for (
    let key = range.startKey;
    key <= range.endKey;
    key = shiftDateKey(key, 1)
  ) {
    const [year, month, day] = key.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    const presentCount = dailyAttendance[key]
      ? [...dailyAttendance[key].values()].reduce(
          (sum, weight) => sum + weight,
          0
        )
      : 0;

    const value = totalEmployees
      ? Math.min(
          100,
          Math.round((presentCount / totalEmployees) * 100)
        )
      : 0;

    trends.push({
      date: key,
      day: date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      }),
      value,
      height: value,
      present: presentCount,
      totalEmployees,
    });
  }

  const sorted = [...trends].sort((a, b) => b.value - a.value);

  return {
    trends,
    totalEmployees,
    peak: sorted[0] || { day: "N/A", value: 0 },
    low: sorted[sorted.length - 1] || { day: "N/A", value: 0 },
  };
};

// Approved leave days, clipped to the selected date range.
const getLeaveUtilization = async (range) => {
  const leaves = await leaveModel.find({
    status: "approved",
    startDate: { $lt: range.end },
    endDate: { $gte: range.start },
  }).select("startDate endDate");

  const monthly = getMonthlyBuckets(range);

  leaves.forEach((leave) => {
    let leaveStart = getISTDateKey(leave.startDate);
    let leaveEnd = getISTDateKey(leave.endDate);

    if (leaveStart < range.startKey) leaveStart = range.startKey;
    if (leaveEnd > range.endKey) leaveEnd = range.endKey;

    for (
      let key = leaveStart;
      key <= leaveEnd;
      key = shiftDateKey(key, 1)
    ) {
      const monthKey = key.slice(0, 7);

      if (monthly[monthKey]) {
        monthly[monthKey].value += 1;
      }
    }
  });

  const data = Object.values(monthly);
  const total = data.reduce((sum, item) => sum + item.value, 0);

  const highest = [...data].sort((a, b) => b.value - a.value)[0];

  return {
    data,
    highest: highest || { month: "N/A", value: 0 },
    average: data.length ? Math.round(total / data.length) : 0,
  };
};

// Approved expenses created during the selected range.
const getExpenseDistribution = async (range) => {
  const expenses = await reimburseModel.find({
    status: "approved",
    createdAt: { $gte: range.start, $lt: range.end },
  }).select("reimburseType totalAmount");

  const categories = {};

  expenses.forEach((expense) => {
    const category = expense.reimburseType || "Other";

    categories[category] =
      (categories[category] || 0) + Number(expense.totalAmount || 0);
  });

  const totalAmount = Object.values(categories).reduce(
    (sum, amount) => sum + amount,
    0
  );

  const colors = {
    Tour: "bg-blue-500",
    LocalTravel: "bg-purple-500",
    Other: "bg-green-500",
  };

  const expenseData = Object.entries(categories)
    .map(([category, amount]) => ({
      category,
      amount: Math.round(amount),
      percentage: totalAmount
        ? Math.round((amount / totalAmount) * 100)
        : 0,
      color: colors[category] || "bg-gray-500",
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    expenseData,
    totalAmount: Math.round(totalAmount),
  };
};

// Tasks are grouped by creation month.
// The current Task model does not have completedAt.
const getTaskMetrics = async (range) => {
  const tasks = await taskModel.find({
    createdAt: { $gte: range.start, $lt: range.end },
  }).select("createdAt status");

  const monthly = getMonthlyBuckets(range);

  tasks.forEach((task) => {
    const key = getMonthKey(task.createdAt);

    if (monthly[key]) {
      monthly[key].total += 1;

      if (task.status === "Done") {
        monthly[key].completed += 1;
      }
    }
  });

  const data = Object.values(monthly).map((item) => ({
    month: item.month,
    value: item.total
      ? Math.round((item.completed / item.total) * 100)
      : 0,
    total: item.total,
    completed: item.completed,
  }));

  const average = data.length
    ? Math.round(
        data.reduce((sum, item) => sum + item.value, 0) / data.length
      )
    : 0;

  const best = [...data].sort((a, b) => b.value - a.value)[0];

  return {
    data,
    best: best || { month: "N/A", value: 0 },
    average,
  };
};

const getKeyMetrics = async (range) => {
  const [
    attendance,
    leaveCount,
    expenseData,
    totalTasks,
  ] = await Promise.all([
    getAttendanceTrends(range),

    leaveModel.countDocuments({
      status: "approved",
      startDate: { $lt: range.end },
      endDate: { $gte: range.start },
    }),

    getExpenseDistribution(range),

    taskModel.countDocuments({
      createdAt: { $gte: range.start, $lt: range.end },
    }),
  ]);

  const averageAttendance = attendance.trends.length
    ? Math.round(
        attendance.trends.reduce((sum, item) => sum + item.value, 0) /
          attendance.trends.length
      )
    : 0;

  return {
    avgAttendance: `${averageAttendance}%`,
    leaveRate: String(leaveCount),
    avgExpense: `₹${expenseData.totalAmount}`,
    totalTasks: String(totalTasks),
    changes: {
      attendance: 0,
      leave: 0,
      expense: 0,
      totalTasks: 0,
    },
  };
};

// Recent employee daily reports within selected range.
const getRecentReports = async (range) => {
  const reports = await dailyReportModel
    .find({
      date: { $gte: range.start, $lt: range.end },
    })
    .populate("employee", "name")
    .sort({ date: -1 })
    .limit(10);

  return reports.map((report) => ({
    _id: report._id,
    title: report.employee?.name
      ? `${report.employee.name} - Daily Report`
      : "Employee Daily Report",
    date: new Date(report.date).toLocaleDateString("en-IN", {
      timeZone: TIME_ZONE,
    }),
    type: "Daily Report",
    status: "Submitted",
    hoursWorked: report.hoursWorked,
    tasks: report.tasks,
    notes: report.notes,
  }));
};

const getReportData = async (reportType, range) => {
  switch (reportType) {
    case "attendance":
      return getAttendanceTrends(range);

    case "leave":
      return getLeaveUtilization(range);

    case "expense":
      return getExpenseDistribution(range);

    case "tasks":
      return getTaskMetrics(range);

    default:
      throw new Error("Invalid report type");
  }
};

module.exports = {
  getRange,
  getAttendanceTrends: async (query) =>
    getAttendanceTrends(getRange(query)),
  getLeaveUtilization: async (query) =>
    getLeaveUtilization(getRange(query)),
  getExpenseDistribution: async (query) =>
    getExpenseDistribution(getRange(query)),
  getTaskMetrics: async (query) =>
    getTaskMetrics(getRange(query)),
  getKeyMetrics: async (query) =>
    getKeyMetrics(getRange(query)),
  getRecentReports: async (query) =>
    getRecentReports(getRange(query)),
  getReportData,
};