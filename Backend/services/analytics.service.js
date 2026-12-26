
const attendanceModel = require("../models/attendance.model");
const leaveModel = require("../models/leave.model");
const reimburseModel = require("../models/reimburse.model");
const taskModel = require("../models/task.model");
const dailyReportModel = require("../models/daily.report.model");
const employeeModel = require("../models/employee.model");

const getDateRange = (months = 6) => {
  const end = new Date();
  const start = new Date();
  start.setMonth(start.getMonth() - months);
  start.setHours(0, 0, 0, 0);
  return { start, end };
};

// 1. Attendance trends - last 7 days
module.exports.getAttendanceTrends = async () => {
  const end = new Date();
  end.setHours(23, 59, 59, 999);

  const start = new Date();
  start.setDate(start.getDate() - 6);
  start.setHours(0, 0, 0, 0);

  const records = await attendanceModel.find({
    date: { $gte: start, $lte: end },
  });

  const totalEmployees = await employeeModel.countDocuments();

  const trends = [];

  for (let i = 0; i < 7; i++) {
    const day = new Date(start);
    day.setDate(start.getDate() + i);

    const nextDay = new Date(day);
    nextDay.setDate(nextDay.getDate() + 1);

    const dayRecords = records.filter((record) => {
      const recordDate = new Date(record.date);
      return recordDate >= day && recordDate < nextDay;
    });

    const present = dayRecords.filter(
      (record) => record.status === "present" || record.status === "late"
    ).length;

    const value = totalEmployees
      ? Math.round((present / totalEmployees) * 100)
      : 0;

    trends.push({
      day: day.toLocaleDateString("en-US", { weekday: "short" }),
      value,
      height: value,
    });
  }

  const sorted = [...trends].sort((a, b) => b.value - a.value);

  return {
    trends,
    peak: sorted[0] || { day: "N/A", value: 0 },
    low: sorted[sorted.length - 1] || { day: "N/A", value: 0 },
  };
};

// 2. Leave utilization - last 6 months
module.exports.getLeaveUtilization = async () => {
  const { start, end } = getDateRange(6);

  const leaves = await leaveModel.find({
    status: "approved",
    startDate: { $lte: end },
    endDate: { $gte: start },
  });

  const monthly = {};

  for (let i = 5; i >= 0; i--) {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - i);

    const key = `${date.getFullYear()}-${date.getMonth()}`;
    monthly[key] = {
      month: date.toLocaleDateString("en-US", { month: "short" }),
      value: 0,
    };
  }

  leaves.forEach((leave) => {
    const date = new Date(leave.startDate);
    const key = `${date.getFullYear()}-${date.getMonth()}`;

    if (monthly[key]) {
      const startDate = new Date(leave.startDate);
      const endDate = new Date(leave.endDate);

      const days =
        Math.floor((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;

      monthly[key].value += Math.max(days, 1);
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

// 3. Expense distribution - approved reimbursements
module.exports.getExpenseDistribution = async () => {
  const { start, end } = getDateRange(6);

  const expenses = await reimburseModel.find({
    status: "approved",
    createdAt: { $gte: start, $lte: end },
  });

  const categories = {};

  expenses.forEach((expense) => {
    const category = expense.reimburseType || "Other";

    if (!categories[category]) {
      categories[category] = 0;
    }

    categories[category] += Number(expense.totalAmount || 0);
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

  const expenseData = Object.entries(categories).map(([category, amount]) => ({
    category,
    amount: Math.round(amount),
    percentage: totalAmount
      ? Math.round((amount / totalAmount) * 100)
      : 0,
    color: colors[category] || "bg-gray-500",
  }));

  return {
    expenseData,
    totalAmount: Math.round(totalAmount),
  };
};

// 4. Task completion metrics - last 6 months
module.exports.getTaskMetrics = async () => {
  const { start, end } = getDateRange(6);

  const tasks = await taskModel.find({
    createdAt: { $gte: start, $lte: end },
  });

  const monthly = {};

  for (let i = 5; i >= 0; i--) {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - i);

    const key = `${date.getFullYear()}-${date.getMonth()}`;

    monthly[key] = {
      month: date.toLocaleDateString("en-US", { month: "short" }),
      total: 0,
      completed: 0,
    };
  }

  tasks.forEach((task) => {
    const date = new Date(task.createdAt);
    const key = `${date.getFullYear()}-${date.getMonth()}`;

    if (monthly[key]) {
      monthly[key].total++;

      if (task.status === "Done") {
        monthly[key].completed++;
      }
    }
  });

  const data = Object.values(monthly).map((item) => ({
    month: item.month,
    value: item.total
      ? Math.round((item.completed / item.total) * 100)
      : 0,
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

// 5. Key metrics
module.exports.getKeyMetrics = async () => {
  const totalEmployees = await employeeModel.countDocuments();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const presentToday = await attendanceModel.countDocuments({
    date: { $gte: today, $lt: tomorrow },
    status: { $in: ["present", "late"] },
  });

  const attendancePercentage = totalEmployees
    ? Math.round((presentToday / totalEmployees) * 100)
    : 0;

  const approvedLeaves = await leaveModel.countDocuments({
    status: "approved",
  });

  const approvedExpenses = await reimburseModel.find({
    status: "approved",
  });

  const totalExpense = approvedExpenses.reduce(
    (sum, item) => sum + Number(item.totalAmount || 0),
    0
  );

  const totalTasks = await taskModel.countDocuments();

  return {
    avgAttendance: `${attendancePercentage}%`,
    leaveRate: `${approvedLeaves}`,
    avgExpense: `₹${Math.round(totalExpense)}`,
    totalTasks: String(totalTasks),
    changes: {
      attendance: 0,
      leave: 0,
      expense: 0,
      totalTasks: 0,
    },
  };
};

// 6. Recent employee daily reports
module.exports.getRecentReports = async () => {
  const reports = await dailyReportModel
    .find({})
    .populate("employee", "name")
    .sort({ date: -1 })
    .limit(10);

  return reports.map((report) => ({
    _id: report._id,
    title: report.employee?.name
      ? `${report.employee.name} - Daily Report`
      : "Employee Daily Report",
    date: new Date(report.date).toLocaleDateString("en-IN"),
    type: "Daily Report",
    status: "Submitted",
    hoursWorked: report.hoursWorked,
    tasks: report.tasks,
    notes: report.notes,
  }));
};
