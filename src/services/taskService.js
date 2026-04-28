const { v4: uuidv4 } = require('uuid');
const { NotFoundError } = require('../utils/errorTypes');

let tasks = [];

class TaskService {
  static async createTask(taskData) {
    const task = {
      id: uuidv4(),
      title: taskData.title,
      description: taskData.description || '',
      status: taskData.status || 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    tasks.push(task);
    return task;
  }

  static async getTasks(filters = {}) {
    let filteredTasks = [...tasks];
    
    if (filters.status) {
      filteredTasks = filteredTasks.filter(task => task.status === filters.status);
    }
    
    filteredTasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    
    const paginatedTasks = filteredTasks.slice(startIndex, endIndex);
    
    return {
      tasks: paginatedTasks,
      pagination: {
        total: filteredTasks.length,
        page,
        limit,
        totalPages: Math.ceil(filteredTasks.length / limit)
      }
    };
  }

  static async getTaskById(id) {
    const task = tasks.find(t => t.id === id);
    
    if (!task) {
      throw new NotFoundError(`任务不存在，ID: ${id}`);
    }
    
    return task;
  }

  static async updateTask(id, updateData) {
    const taskIndex = tasks.findIndex(t => t.id === id);
    
    if (taskIndex === -1) {
      throw new NotFoundError(`任务不存在，ID: ${id}`);
    }
    
    const updatedTask = {
      ...tasks[taskIndex],
      ...updateData,
      updatedAt: new Date().toISOString()
    };
    
    tasks[taskIndex] = updatedTask;
    return updatedTask;
  }

  static async deleteTask(id) {
    const taskIndex = tasks.findIndex(t => t.id === id);
    
    if (taskIndex === -1) {
      throw new NotFoundError(`任务不存在，ID: ${id}`);
    }
    
    const deletedTask = tasks[taskIndex];
    tasks.splice(taskIndex, 1);
    
    return deletedTask;
  }
}

module.exports = TaskService;