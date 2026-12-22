const taskModel = require("../models/task.model");

// Create a new task
module.exports.createTask = async (taskData) => {
  if (!taskData.title || !taskData.createdBy) {
    throw new Error("Please provide title and createdBy");
  }

  // Set progress based on status if not provided
  if (taskData.progress === undefined) {
    switch (taskData.status) {
      case "To Do":
        taskData.progress = 0;
        break;
      case "In Progress":
        taskData.progress = 50;
        break;
      case "Done":
        taskData.progress = 100;
        break;
      default:
        taskData.progress = 0;
    }
  }

  const task = new taskModel(taskData);
  return await task.save();
};

// Get all tasks
module.exports.getAllTasks = async () => {
  return await taskModel.find().populate('assignedTo', 'name position').populate('createdBy', 'name position');
};

// Get tasks assigned to an employee
module.exports.getTasksByEmployee = async (employeeId) => {
  return await taskModel.find({ assignedTo: employeeId }).populate('assignedTo', 'name').populate('createdBy', 'name');
};

// Get tasks created by an employee
module.exports.getTasksCreatedByEmployee = async (employeeId) => {
  return await taskModel.find({ createdBy: employeeId }).populate('assignedTo', 'name').populate('createdBy', 'name position');
};

// Get task by ID
module.exports.getTaskById = async (id) => {
  const task = await taskModel.findById(id).populate('assignedTo', 'name position').populate('createdBy', 'name position').populate('comments.author', 'name');
  if (!task) {
    throw new Error("Task not found");
  }
  // Filter invalid comments
  if (Array.isArray(task.comments)) {
    task.comments = task.comments.filter(comment => comment && typeof comment === 'object' && comment.author && comment.content);
  } else {
    task.comments = [];
  }
  return task;
};

// Update task
module.exports.updateTask = async (id, updates) => {
  // If status is being updated and progress is not provided, set progress based on new status
  if (updates.status && updates.progress === undefined) {
    switch (updates.status) {
      case "To Do":
        updates.progress = 0;
        break;
      case "In Progress":
        updates.progress = 50;
        break;
      case "Done":
        updates.progress = 100;
        break;
      default:
        updates.progress = 0;
    }
  }

  const task = await taskModel.findByIdAndUpdate(id, updates, { new: true }).populate('assignedTo', 'name').populate('createdBy', 'name position');
  if (!task) {
    throw new Error("Task not found");
  }
  return task;
};

// Delete task
module.exports.deleteTask = async (id) => {
  const task = await taskModel.findByIdAndDelete(id);
  if (!task) {
    throw new Error("Task not found");
  }
  return { message: "Task deleted successfully" };
};

// Get tasks by status
module.exports.getTasksByStatus = async (status) => {
  return await taskModel.find({ status }).populate('assignedTo', 'name').populate('createdBy', 'name');
};

// Add a comment to a task
module.exports.addComment = async (taskId, commentData) => {
  const task = await taskModel.findById(taskId);
  if (!task) {
    throw new Error("Task not found");
  }
  // Ensure comments is an array
  if (!Array.isArray(task.comments)) {
    task.comments = [];
  }
  // Filter out invalid comments (e.g., numbers like 0)
  task.comments = task.comments.filter(comment => comment && typeof comment === 'object' && comment.author && comment.content);
  task.comments.push(commentData);
  return await task.save();
};

// Get comments for a task
module.exports.getComments = async (taskId) => {
  const task = await taskModel.findById(taskId).populate('comments.author', 'name');
  if (!task) {
    throw new Error("Task not found");
  }
  // Ensure comments is an array and filter valid comments
  const comments = Array.isArray(task.comments) ? task.comments : [];
  return comments.filter(comment => comment && typeof comment === 'object' && comment.author && comment.content);
};
