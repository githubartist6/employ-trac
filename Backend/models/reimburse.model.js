const mongoose = require("mongoose");

const reimburseSchema = new mongoose.Schema({
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "employee",
    required: true,
  },
  reimburseType: {
    type: String,
    enum: ["Tour", "LocalTravel"],
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  purpose: {
    type: String,
    required: false,
  },
  startDate: {
    type: Date,
    required: false,
  },
  endDate: {
    type: Date,
    required: false,
  },
  client: {
    type: String,
    enum: ["Client A", "Client B", "Client C", "None"],
    required: true,
  },
  mode: {
    type: String,
    required: false,
  },
  ticketAmount: {
    type: Number,
    required: false,
  },
  lodgingYesNo: {
    type: String,
    enum: ["yes", "no"],
    required: false,
  },
  lodgingLocation: {
    type: String,
    required: false,
  },
  hotelName: {
    type: String,
    required: false,
  },
  lodgingAmount: {
    type: Number,
    required: false,
  },
  foodYesNo: {
    type: String,
    enum: ["yes", "no"],
    required: false,
  },
  foodAmount: {
    type: Number,
    required: false,
  },
  grandTotal: {
    type: Number,
    required: false,
  },
  location: {
    type: String,
    required: false,
  },
  lodging: {
    type: Number,
    required: false,
  },
  food: {
    type: Number,
    required: false,
  },
  localConveyance: {
    type: Number,
    required: false,
  },
  totalAmount: {
    type: Number,
    required: true,
  },
  vehicleType: {
    type: String,
    enum: ["Cab", "Auto", "Bike", "Own"],
    required: false,
  },
  vehicleFareAmount: {
    type: Number,
    required: false,
  },
  description: {
    type: String,
    required: true,
  },
  travelReceipt: {
    filename: { type: String, required: false },
    path: { type: String, required: false },
  },
  lodgingReceipt: {
    type: String,
    required: false,
  },
  foodReceipt: {
    type: String,
    required: false,
  },
  status: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "pending",
  },
  approver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "admin",
  },
}, {
  timestamps: true
});

const reimburseModel = mongoose.model("reimburse", reimburseSchema);
module.exports = reimburseModel;
