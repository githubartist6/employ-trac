const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const employeeSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false,
    },
    name: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      required: true,
      default: "employee",
    },
    company: {
      type: String,
    },
    phone: {
      type: String,
    },
    position: {
      type: String,
    },
    department: {
      type: String,
    },
    address: {
      type: String,
    },
    dateOfJoining: {
      type: Date,
    },
    profilePicture: {
      type: String,
    },
    totalCasualLeave: {
      type: Number,
      default: 6,
    },
    totalSickLeave: {
      type: Number,
      default: 6,
    },
    totalEarnedLeave: {
      type: Number,
      default: 12,
    },
    casualLeaveUsed: {
      type: Number,
      default: 0,
    },
    sickLeaveUsed: {
      type: Number,
      default: 0,
    },
    earnedLeaveUsed: {
      type: Number,
      default: 0,
    },
    totalUsed: {
      type: Number,
      default: 0,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "admin",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

employeeSchema.statics.hashPassword = async function (password) {
  return await bcrypt.hash(password, 10);
};

employeeSchema.methods.comparePassword = async function (password) {
  return await bcrypt.compare(password, this.password);
};

// Sign with JWT and return
employeeSchema.methods.getSignedJwtToken = function () {
  return jwt.sign({ id: this._id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE,
  });
};

const employeeModel = mongoose.model("employee", employeeSchema);
module.exports = employeeModel;
