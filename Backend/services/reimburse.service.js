const reimburseModel = require("../models/reimburse.model");
const notificationService = require("./notification.service");
const adminService = require("./admin.service");

module.exports.submitReimburse = async ({
  employeeId,
  reimburseType,
  title,
  purpose,
  client,
  startDate,
  endDate,
  mode,
  ticketAmount,
  lodgingYesNo,
  lodgingLocation,
  hotelName,
  lodgingAmount,
  foodYesNo,
  foodAmount,
  grandTotal,
  location,
  lodging,
  food,
  localConveyance,
  totalAmount,
  vehicleType,
  vehicleFareAmount,
  description,
  travelReceipt,
  lodgingReceipt,
  foodReceipt,
}) => {
  if (
    !employeeId ||
    !reimburseType ||
    !title ||
    !client ||
    !totalAmount ||
    !description
  ) {
    throw new Error("Missing required fields");
  }

  const reimburse = await reimburseModel.create({
    employee: employeeId,
    reimburseType,
    title,
    purpose,
    client,
    startDate,
    endDate,
    mode,
    ticketAmount,
    lodgingYesNo,
    lodgingLocation,
    hotelName,
    lodgingAmount,
    foodYesNo,
    foodAmount,
    grandTotal,
    location,
    lodging,
    food,
    localConveyance,
    totalAmount,
    vehicleType,
    vehicleFareAmount,
    description,
    travelReceipt,
    lodgingReceipt,
    foodReceipt,
  });

  // Populate employee to get name
  await reimburse.populate("employee");

  // Get all admins
  const admins = await adminService.getAllAdmins();

  // Create notifications for all admins
  for (const admin of admins) {
    await notificationService.createNotification(
      admin._id,
      "reimburse_approval",
      "New Reimbursement Request",
      `${reimburse.employee.name} has submitted a reimbursement request for ${title} amounting to ${totalAmount}`,
      { reimburseId: reimburse._id, employeeId: employeeId }
    );
  }

  return reimburse;
};

// Get all reimburses
module.exports.getAllReimburses = async () => {
  return await reimburseModel.find().populate("employee").populate("approver");
};

// Get reimburses by employee ID
module.exports.getMyReimburses = async (employeeId) => {
  return await reimburseModel
    .find({ employee: employeeId })
    .populate("employee")
    .populate("approver");
};

// Get reimburse by ID
module.exports.getReimburseById = async (id) => {
  const reimburse = await reimburseModel
    .findById(id)
    .populate("employee")
    .populate("approver");
  if (!reimburse) {
    throw new Error("Reimburse not found");
  }
  return reimburse;
};

// Update reimburse
module.exports.updateReimburse = async (id, updates) => {
  const reimburse = await reimburseModel.findByIdAndUpdate(id, updates, {
    new: true,
  });
  if (!reimburse) {
    throw new Error("Reimburse not found");
  }
  return reimburse;
};

// Delete reimburse
module.exports.deleteReimburse = async (id) => {
  const reimburse = await reimburseModel.findByIdAndDelete(id);
  if (!reimburse) {
    throw new Error("Reimburse not found");
  }
  return { message: "Reimburse deleted successfully" };
};

// Approve reimburse
module.exports.approveReimburse = async (id, approverId) => {
  const reimburse = await reimburseModel
    .findByIdAndUpdate(
      id,
      { status: "approved", approver: approverId },
      { new: true }
    )
    .populate("employee")
    .populate("approver");
  if (!reimburse) {
    throw new Error("Reimburse not found");
  }

  // Create notification
  await notificationService.createNotification(
    reimburse.employee._id,
    "reimburse_approval",
    "Reimbursement Approved",
    `Your reimbursement request for ${reimburse.title} has been approved.`,
    { reimburseId: reimburse._id, status: "approved" }
  );

  return reimburse;
};

// Reject reimburse
module.exports.rejectReimburse = async (id, approverId) => {
  const reimburse = await reimburseModel
    .findByIdAndUpdate(
      id,
      { status: "rejected", approver: approverId },
      { new: true }
    )
    .populate("approver");
  if (!reimburse) {
    throw new Error("Reimburse not found");
  }
  return reimburse;
};

// Get recent reimbursements
module.exports.getRecentReimbursements = async () => {
  return await reimburseModel
    .find({})
    .populate("employee")
    .sort({ createdAt: -1 })
    .limit(10);
};
