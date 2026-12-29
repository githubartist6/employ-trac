
const mongoose = require("mongoose");

const locationSchema = new mongoose.Schema(
  {
    latitude: {
      type: Number,
    },
    longitude: {
      type: Number,
    },
    address: {
      type: String,
      default: "",
    },
    accuracy: {
      type: Number,
    },
    capturedAt: {
      type: Date,
    },
  },
  { _id: false }
);

const locationHistorySchema = new mongoose.Schema(
  {
    latitude: {
      type: Number,
      required: true,
    },
    longitude: {
      type: Number,
      required: true,
    },
    address: {
      type: String,
      default: "",
    },
    accuracy: {
      type: Number,
    },
    capturedAt: {
      type: Date,
      required: true,
    },
    receivedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const attendanceSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "employee",
      required: true,
      index: true,
    },

    date: {
      type: Date,
      required: true,
      index: true,
    },

    checkInTime: {
      type: String,
    },

    checkOutTime: {
      type: String,
      default: "",
    },

    // Latest location (backward compatibility)
    location: {
      type: locationSchema,
      default: null,
    },

    // Check-in location
    checkInLocation: {
      type: locationSchema,
      default: null,
    },

    // Check-out location
    checkOutLocation: {
      type: locationSchema,
      default: null,
    },

    // Background location updates
    locationHistory: {
      type: [locationHistorySchema],
      default: [],
    },

    trackingActive: {
      type: Boolean,
      default: false,
    },

    trackingStartedAt: {
      type: Date,
      default: null,
    },

    trackingStoppedAt: {
      type: Date,
      default: null,
    },

    lastLocationUpdate: {
      type: Date,
      default: null,
    },

    totalHours: {
      type: Number,
      default: 0,
    },

    status: {
      type: String,
      enum: ["present", "absent", "late", "half-day"],
      default: "present",
    },
  },
  {
    timestamps: true,
  }
);

attendanceSchema.index({ employee: 1, date: -1 });

const attendanceModel = mongoose.model(
  "attendance",
  attendanceSchema
);

module.exports = attendanceModel;
