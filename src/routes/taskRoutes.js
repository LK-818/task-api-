const express = require('express');
const router = express.Router();
const TaskController = require('../controllers/taskController');
const { validate, taskSchemas } = require('../utils/validator');
const { authenticate, requirePermission, optionalAuth } = require('../middleware/authMiddleware');

router.post('/', 
  validate(taskSchemas.create, 'body'),
  optionalAuth,
  TaskController.createTask
);

router.get('/', 
  validate(taskSchemas.query, 'query'),
  optionalAuth,
  TaskController.getTasks
);

router.get('/:id', 
  validate(taskSchemas.taskId, 'params'),
  optionalAuth,
  TaskController.getTaskById
);

router.put('/:id', 
  validate(taskSchemas.taskId, 'params'),
  validate(taskSchemas.update, 'body'),
  optionalAuth,
  TaskController.updateTask
);

router.delete('/:id', 
  validate(taskSchemas.taskId, 'params'),
  authenticate,
  requirePermission('delete'),
  TaskController.deleteTask
);

module.exports = router;