const taskService = require('../services/task.service');

module.exports.createTask = async (req, res) => {
  try {
    const taskData = {
      ...req.body,
      createdBy: req.user.id
    };
    const task = await taskService.createTask(taskData);
    res.status(201).json({ success: true, task });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

module.exports.getAllTasks = async (req, res) => {
  try {
    const tasks = await taskService.getAllTasks();
    res.status(200).json(tasks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports.getMyTasks = async (req, res) => {
  try {
    const employeeId = req.user.id;
    const tasks = await taskService.getTasksByEmployee(employeeId);
    const createdTasks = await taskService.getTasksCreatedByEmployee(employeeId);
    // Combine and remove duplicates
    const allTasks = [...tasks, ...createdTasks.filter(ct => !tasks.some(t => t._id.equals(ct._id)))];
    res.status(200).json(allTasks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports.getTasksCreatedByMe = async (req, res) => {
  try {
    const employeeId = req.user.id;
    const tasks = await taskService.getTasksCreatedByEmployee(employeeId);
    res.status(200).json(tasks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports.getTaskById = async (req, res) => {
  try {
    const task = await taskService.getTaskById(req.params.id);
    res.status(200).json({ success: true, data: task });
  } catch (error) {
    res.status(404).json({ success: false, message: error.message });
  }
};

module.exports.updateTask = async (req, res) => {
  try {
    const task = await taskService.updateTask(req.params.id, req.body);
    res.status(200).json(task);
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
};

module.exports.deleteTask = async (req, res) => {
  try {
    const result = await taskService.deleteTask(req.params.id);
    res.status(200).json(result);
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
};

module.exports.getTasksByStatus = async (req, res) => {
  try {
    const { status } = req.params;
    const tasks = await taskService.getTasksByStatus(status);
    res.status(200).json(tasks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports.addComment = async (req, res) => {
  try {
    const commentData = {
      ...req.body,
      author: req.user.id,
      authorType: req.user.role === 'admin' || req.user.role === 'superadmin' ? 'admin' : 'employee'
    };
    const task = await taskService.addComment(req.params.id, commentData);
    res.status(201).json({ success: true, task });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

module.exports.getComments = async (req, res) => {
  try {
    const comments = await taskService.getComments(req.params.id);
    res.status(200).json(comments);
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
};

module.exports.getTasksByEmployeeId = async (req, res) => {
  try {
    const employeeId = req.params.employeeId;
    const tasks = await taskService.getTasksByEmployee(employeeId);
    const createdTasks = await taskService.getTasksCreatedByEmployee(employeeId);
    // Combine and remove duplicates
    const allTasks = [...tasks, ...createdTasks.filter(ct => !tasks.some(t => t._id.equals(ct._id)))];
    res.status(200).json({ success: true, data: allTasks });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
