const express = require('express');
const taskRoutes = require('./routes/taskRoutes');
const errorHandler = require('./middleware/errorHandler');
const requestLogger = require('./middleware/requestLogger');
const { NotFoundError } = require('./utils/errorTypes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(requestLogger);

app.use('/api/tasks', taskRoutes);

app.use('*', (req, res, next) => {
  next(new NotFoundError(`路由 ${req.originalUrl} 不存在`));
});

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`任务管理API服务已启动，端口: ${PORT}`);
  console.log(`API文档: http://localhost:${PORT}/api/tasks`);
});