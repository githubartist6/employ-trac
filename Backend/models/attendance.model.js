const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema({
    employee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "employee",
        required: true,
    },
    date: {
        type: Date,
        required: true,
    },
    checkInTime: {
        type: String,
    },
    checkOutTime: {
        type: String,
    },
    location: {
        latitude: {
            type: Number,
        },
        longitude: {
            type: Number,
        },
        address: {
            type: String,
        },
    },
    totalHours: {
        type: Number,
    },
    status: {
        type: String,
        enum: ["present", "absent", "late", "half-day"],
        default: "present",
    },
}, {
    timestamps: true,
});

const attendanceModel = mongoose.model("attendance", attendanceSchema);
module.exports = attendanceModel;
