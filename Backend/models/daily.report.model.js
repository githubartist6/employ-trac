const mongoose = require("mongoose");

const reportSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "employee",
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    tasks: [
      {
        type: String,
      },
    ],
    hoursWorked: {
      type: Number,
      required: true,
    },
    challengeFaced: {
      type: String,
    },
    nextSteps: {
      type: String,
    },
    notes: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

const dailyReportModel = mongoose.model("dailyReport", reportSchema);
module.exports = dailyReportModel;
