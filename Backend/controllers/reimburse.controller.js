const reimburseService = require("../services/reimburse.service");

class ReimburseController {
  // Submit a new reimburse
  async submitReimburse(req, res) {
    try {
      const employeeId = req.user.id;
      const reimburseData = req.body;

      // Handle file upload
      let travelReceipt = null;
      if (req.file) {
        travelReceipt = {
          filename: req.file.filename,
          path: req.file.path,
          originalname: req.file.originalname,
          mimetype: req.file.mimetype,
          size: req.file.size,
        };
      }

      const reimburse = await reimburseService.submitReimburse({
        employeeId,
        ...reimburseData,
        travelReceipt,
      });
      res.status(201).json({
        success: true,
        data: reimburse,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get all reimburses
  async getAllReimburses(req, res) {
    try {
      const reimburses = await reimburseService.getAllReimburses();
      res.status(200).json({
        success: true,
        data: reimburses,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get my reimburses
  async getMyReimburses(req, res) {
    try {
      const employeeId = req.user.id;
      const reimburses = await reimburseService.getMyReimburses(employeeId);
      res.status(200).json({
        success: true,
        data: reimburses,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get reimburses for a specific employee (admin)
  async getReimbursesByEmployee(req, res) {
    try {
      const employeeId = req.params.employeeId;
      const reimburses = await reimburseService.getMyReimburses(employeeId);
      res.status(200).json({
        success: true,
        data: reimburses,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Get reimburse by ID
  async getReimburseById(req, res) {
    try {
      const reimburse = await reimburseService.getReimburseById(req.params.id);
      res.status(200).json({
        success: true,
        data: reimburse,
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Update reimburse
  async updateReimburse(req, res) {
    try {
      const reimburse = await reimburseService.updateReimburse(
        req.params.id,
        req.body
      );
      res.status(200).json({
        success: true,
        data: reimburse,
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Delete reimburse
  async deleteReimburse(req, res) {
    try {
      const result = await reimburseService.deleteReimburse(req.params.id);
      res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Approve reimburse
  async approveReimburse(req, res) {
    try {
      const approverId = req.user.id;
      const reimburse = await reimburseService.approveReimburse(req.params.id, approverId);
      res.status(200).json({
        success: true,
        data: reimburse,
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message,
      });
    }
  }

  // Reject reimburse
  async rejectReimburse(req, res) {
    try {
      const approverId = req.user.id;
      const reimburse = await reimburseService.rejectReimburse(req.params.id, approverId);
      res.status(200).json({
        success: true,
        data: reimburse,
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message,
      });
    }
  }
}

module.exports = new ReimburseController();
