const express = require('express');
const router = express.Router();
const TaskController = require('../controllers/taskController');
const { validate, taskSchemas } = require('../utils/validator');

router.post('/', 
  validate(taskSchemas.create, 'body'),
  TaskController.createTask
);

router.get('/', 
  validate(taskSchemas.query, 'query'),
  TaskController.getTasks
);

router.get('/:id', 
  validate(taskSchemas.taskId, 'params'),
  TaskController.getTaskById
);

router.put('/:id', 
  validate(taskSchemas.taskId, 'params'),
  validate(taskSchemas.update, 'body'),
  TaskController.updateTask
);

router.delete('/:id', 
  validate(taskSchemas.taskId, 'params'),
  TaskController.deleteTask
);

module.exports = router;