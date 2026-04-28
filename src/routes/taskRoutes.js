const express = require('express');
const router = express.Router();
const TaskController = require('../controllers/taskController');
const { validate, taskSchemas } = require('../utils/validator');
const { authenticate, requirePermission, optionalAuth } = require('../middleware/authMiddleware');
const { antiDuplicate } = require('../middleware/antiDuplicate');
const { moderateLimiter } = require('../middleware/rateLimiter');
const { mediumTimeout } = require('../middleware/timeoutHandler');

const writeOperationAntiDuplicate = antiDuplicate({
  windowMs: 3000,
  maxRequests: 1,
  useBodyHash: true,
  useIdempotencyKey: true,
  methods: ['POST', 'PUT', 'DELETE']
});

router.use(mediumTimeout);
router.use(moderateLimiter);

router.post('/', 
  writeOperationAntiDuplicate,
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
  writeOperationAntiDuplicate,
  validate(taskSchemas.taskId, 'params'),
  validate(taskSchemas.update, 'body'),
  optionalAuth,
  TaskController.updateTask
);

router.delete('/:id', 
  writeOperationAntiDuplicate,
  validate(taskSchemas.taskId, 'params'),
  authenticate,
  requirePermission('delete'),
  TaskController.deleteTask
);

module.exports = router;