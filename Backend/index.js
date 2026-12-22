const dotenv = require("dotenv");
dotenv.config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const { createServer } = require("http");
const { Server } = require("socket.io");
const { connectDB } = require("./config/db");

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // Adjust for production
    methods: ["GET", "POST"],
  },
});

// Connect to database
connectDB();

// Register all models to ensure they are available for population
require("./models/admin.model");
require("./models/employee.model");
require("./models/leave.model");
require("./models/reimburse.model");
require("./models/attendance.model");
require("./models/daily.report.model");
require("./models/notification.model");

// Middleware
// Parse JSON first, then log it in a safe way (avoid express.raw which may leave a Buffer)
app.use(express.json());
app.use((req, res, next) => {
  const contentType = req.headers["content-type"] || "";
  if (contentType.toLowerCase().includes("application/json")) {
    try {
      console.log("Raw body:", JSON.stringify(req.body));
    } catch (err) {
      console.log(
        "Raw body (raw):",
        req.body && req.body.toString ? req.body.toString() : req.body
      );
    } a
  }
  next();
});
app.use(cors());

// Serve static files from uploads directory
app.use("/uploads", express.static("uploads"));

// Routes
const adminRoutes = require("./routes/admin.route");
app.use("/admin", adminRoutes);

const employeeRoutes = require("./routes/employee.route");
app.use("/employee", employeeRoutes);

const leaveRoutes = require("./routes/leave.route");
app.use("/leave", leaveRoutes);

const reimburseRoutes = require("./routes/reimburse.route");
app.use("/reimburse", reimburseRoutes);

const dailyReportRoutes = require("./routes/daily.report.route");
app.use("/daily-report", dailyReportRoutes);

const attendanceRoutes = require("./routes/attendance.route");
app.use("/attendance", attendanceRoutes);

const notificationRoutes = require("./routes/notification.route");
app.use("/notifications", notificationRoutes);

const taskRoutes = require("./routes/task.route");
app.use("/tasks", taskRoutes);

// Socket.IO connection handling
io.on("connection", (socket) => {
  console.log("A user connected:", socket.id);

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

// Make io accessible in other modules
global.io = io;

server.listen(process.env.PORT, "0.0.0.0", () => {
  console.log(`Server is running on port: ${process.env.PORT}`);
});

app.get("/", (req, res) => {
  res.send("Hello World!");
});
