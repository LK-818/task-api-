const TaskService = require('../services/taskService');
const { ApiResponse, sendResponse } = require('../utils/response');
const asyncHandler = require('../middleware/asyncHandler');
const { ValidationError } = require('../utils/errorTypes');

class TaskController {
  static createTask = asyncHandler(async (req, res) => {
    const taskData = req.body;
    
    if (!taskData || Object.keys(taskData).length === 0) {
      throw new ValidationError('请求体不能为空');
    }
    
    if (!taskData.title || taskData.title.trim() === '') {
      throw new ValidationError('标题不能为空');
    }
    
    const task = await TaskService.createTask(taskData);
    const response = ApiResponse.created(task, '任务创建成功');
    sendResponse(res, response);
  });

  static getTasks = asyncHandler(async (req, res) => {
    const filters = {
      status: req.query.status,
      page: req.query.page ? parseInt(req.query.page) : 1,
      limit: req.query.limit ? parseInt(req.query.limit) : 10
    };
    
    const result = await TaskService.getTasks(filters);
    const response = ApiResponse.success(result, '任务列表获取成功');
    sendResponse(res, response);
  });

  static getTaskById = asyncHandler(async (req, res) => {
    const { id } = req.params;
    
    if (!id || id.trim() === '') {
      throw new ValidationError('任务ID不能为空');
    }
    
    const task = await TaskService.getTaskById(id);
    const response = ApiResponse.success(task, '任务获取成功');
    sendResponse(res, response);
  });

  static updateTask = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const updateData = req.body;
    
    if (!id || id.trim() === '') {
      throw new ValidationError('任务ID不能为空');
    }
    
    if (!updateData || Object.keys(updateData).length === 0) {
      throw new ValidationError('更新数据不能为空');
    }
    
    if (updateData.title !== undefined && (updateData.title === null || updateData.title.trim() === '')) {
      throw new ValidationError('标题不能为空');
    }
    
    const task = await TaskService.updateTask(id, updateData);
    const response = ApiResponse.success(task, '任务更新成功');
    sendResponse(res, response);
  });

  static deleteTask = asyncHandler(async (req, res) => {
    const { id } = req.params;
    
    if (!id || id.trim() === '') {
      throw new ValidationError('任务ID不能为空');
    }
    
    const task = await TaskService.deleteTask(id);
    const response = ApiResponse.success(task, '任务删除成功');
    sendResponse(res, response);
  });
}

module.exports = TaskController;