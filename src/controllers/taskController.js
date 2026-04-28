const TaskService = require('../services/taskService');
const { ApiResponse, sendResponse } = require('../utils/response');

class TaskController {
  static async createTask(req, res, next) {
    try {
      const taskData = req.body;
      const task = await TaskService.createTask(taskData);
      const response = ApiResponse.created(task, '任务创建成功');
      sendResponse(res, response);
    } catch (error) {
      next(error);
    }
  }

  static async getTasks(req, res, next) {
    try {
      const filters = {
        status: req.query.status,
        page: parseInt(req.query.page) || 1,
        limit: parseInt(req.query.limit) || 10
      };
      
      const result = await TaskService.getTasks(filters);
      const response = ApiResponse.success(result, '任务列表获取成功');
      sendResponse(res, response);
    } catch (error) {
      next(error);
    }
  }

  static async getTaskById(req, res, next) {
    try {
      const { id } = req.params;
      const task = await TaskService.getTaskById(id);
      const response = ApiResponse.success(task, '任务获取成功');
      sendResponse(res, response);
    } catch (error) {
      next(error);
    }
  }

  static async updateTask(req, res, next) {
    try {
      const { id } = req.params;
      const updateData = req.body;
      const task = await TaskService.updateTask(id, updateData);
      const response = ApiResponse.success(task, '任务更新成功');
      sendResponse(res, response);
    } catch (error) {
      next(error);
    }
  }

  static async deleteTask(req, res, next) {
    try {
      const { id } = req.params;
      const task = await TaskService.deleteTask(id);
      const response = ApiResponse.success(task, '任务删除成功');
      sendResponse(res, response);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = TaskController;