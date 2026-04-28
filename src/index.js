const express = require('express');
const taskRoutes = require('./routes/taskRoutes');
const errorHandler = require('./middleware/errorHandler');
const requestLogger = require('./middleware/requestLogger');
const { NotFoundError, InternalServerError } = require('./utils/errorTypes');

process.on('uncaughtException', (err) => {
  console.error('========================================');
  console.error('未捕获的异常 (uncaughtException):');
  console.error('========================================');
  console.error('时间:', new Date().toISOString());
  console.error('错误名称:', err.name);
  console.error('错误消息:', err.message);
  console.error('错误堆栈:', err.stack);
  console.error('========================================');
  
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('========================================');
  console.error('未处理的 Promise 拒绝 (unhandledRejection):');
  console.error('========================================');
  console.error('时间:', new Date().toISOString());
  console.error('Promise:', promise);
  console.error('原因:', reason);
  if (reason instanceof Error) {
    console.error('错误名称:', reason.name);
    console.error('错误消息:', reason.message);
    console.error('错误堆栈:', reason.stack);
  }
  console.error('========================================');
  
  process.exit(1);
});

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '10mb' }));

app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    const { ValidationError } = require('./utils/errorTypes');
    return next(new ValidationError('JSON 格式错误: ' + err.message));
  }
  next(err);
});

app.use(requestLogger);

app.use('/api/tasks', taskRoutes);

app.use('*', (req, res, next) => {
  next(new NotFoundError(`路由 ${req.originalUrl} 不存在`));
});

app.use(errorHandler);

const server = app.listen(PORT, () => {
  console.log('========================================');
  console.log('任务管理API服务已启动');
  console.log('========================================');
  console.log(`端口: ${PORT}`);
  console.log(`环境: ${process.env.NODE_ENV || 'development'}`);
  console.log(`启动时间: ${new Date().toISOString()}`);
  console.log('========================================');
  console.log('API 端点:');
  console.log('  POST   /api/tasks     - 创建任务');
  console.log('  GET    /api/tasks     - 查询任务列表');
  console.log('  GET    /api/tasks/:id - 查询单个任务');
  console.log('  PUT    /api/tasks/:id - 更新任务');
  console.log('  DELETE /api/tasks/:id - 删除任务 (需要权限)');
  console.log('========================================');
  console.log('测试 Token:');
  console.log('  Admin:  admin-secret-token-12345 (有删除权限)');
  console.log('  User:   user-secret-token-12345 (无删除权限)');
  console.log('========================================');
});

process.on('SIGTERM', () => {
  console.log('收到 SIGTERM 信号，正在关闭服务器...');
  server.close(() => {
    console.log('服务器已正常关闭');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('\n收到 SIGINT 信号，正在关闭服务器...');
  server.close(() => {
    console.log('服务器已正常关闭');
    process.exit(0);
  });
});

module.exports = { app, server };