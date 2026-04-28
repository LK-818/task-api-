const express = require('express');
const taskRoutes = require('./routes/taskRoutes');
const errorHandler = require('./middleware/errorHandler');
const requestLogger = require('./middleware/requestLogger');
const { NotFoundError, InternalServerError, getFriendlyMessage } = require('./utils/errorTypes');
const { getStats: getRateLimitStats } = require('./middleware/rateLimiter');
const { getStats: getAntiDuplicateStats } = require('./middleware/antiDuplicate');

const startTime = Date.now();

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

const formatUptime = (ms) => {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) {
    return `${days}天 ${hours % 24}小时 ${minutes % 60}分钟`;
  } else if (hours > 0) {
    return `${hours}小时 ${minutes % 60}分钟 ${seconds % 60}秒`;
  } else if (minutes > 0) {
    return `${minutes}分钟 ${seconds % 60}秒`;
  }
  return `${seconds}秒`;
};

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

app.get('/health', (req, res) => {
  const now = Date.now();
  const uptime = now - startTime;
  const rateLimitStats = getRateLimitStats();
  const antiDuplicateStats = getAntiDuplicateStats();
  
  const healthCheck = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: formatUptime(uptime),
    uptimeMs: uptime,
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    services: {
      taskManagement: 'operational'
    },
    stats: {
      rateLimiter: {
        totalClients: rateLimitStats.totalClients,
        totalHits: rateLimitStats.totalHits
      },
      antiDuplicate: {
        totalRequestsInStore: antiDuplicateStats.totalRequestsInStore,
        totalProcessingRequests: antiDuplicateStats.totalProcessingRequests
      }
    },
    memory: {
      used: process.memoryUsage().heapUsed,
      total: process.memoryUsage().heapTotal
    }
  };
  
  res.json({
    code: 200,
    message: '服务健康',
    success: true,
    data: healthCheck,
    timestamp: new Date().toISOString()
  });
});

app.get('/ready', (req, res) => {
  res.json({
    code: 200,
    message: '服务就绪',
    success: true,
    data: {
      status: 'ready',
      timestamp: new Date().toISOString()
    },
    timestamp: new Date().toISOString()
  });
});

app.use(requestLogger);

app.use('/api/tasks', taskRoutes);

app.use('*', (req, res, next) => {
  next(new NotFoundError(`您访问的路由 ${req.originalUrl} 不存在，请检查URL是否正确'));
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
  console.log('  GET    /health        - 健康检查');
  console.log('  GET    /ready         - 就绪检查');
  console.log('  POST   /api/tasks      - 创建任务');
  console.log('  GET    /api/tasks      - 查询任务列表');
  console.log('  GET    /api/tasks/:id  - 查询单个任务');
  console.log('  PUT    /api/tasks/:id  - 更新任务');
  console.log('  DELETE /api/tasks/:id  - 删除任务 (需要权限)');
  console.log('========================================');
  console.log('功能特性:');
  console.log('  ✓ 防重复提交 (3秒内相同请求)');
  console.log('  ✓ 请求频率限制 (1分钟100次)');
  console.log('  ✓ 请求超时处理 (15秒)');
  console.log('  ✓ 权限控制 (删除需要admin权限)');
  console.log('  ✓ 参数校验 (Joi)');
  console.log('  ✓ 全局异常捕获');
  console.log('  ✓ 统一响应格式');
  console.log('========================================');
  console.log('测试 Token:');
  console.log('  Admin:  admin-secret-token-12345 (有删除权限)');
  console.log('  User:   user-secret-token-12345 (无删除权限)');
  console.log('========================================');
  console.log('幂等性支持:');
  console.log('  使用 Idempotency-Key 请求头避免重复提交');
  console.log('  示例: Idempotency-Key: my-unique-key-123');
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