const { InternalServerError, RequestTimeoutError } = require('../utils/errorTypes');

const DEFAULT_TIMEOUT = 30000;

class RequestTimeoutError extends Error {
  constructor(message = '请求超时') {
    super(message);
    this.name = 'RequestTimeoutError';
    this.statusCode = 408;
    this.code = 'REQUEST_TIMEOUT';
    Error.captureStackTrace(this, this.constructor);
  }
}

const timeoutHandler = (timeout = DEFAULT_TIMEOUT) => {
  return (req, res, next) => {
    let timeoutId = null;
    let isTimedOut = false;
    
    const onTimeout = () => {
      if (res.headersSent || res.writableEnded) {
        return;
      }
      
      isTimedOut = true;
      
      console.error(`[请求超时] 方法: ${req.method}, 路径: ${req.path}, 超时时间: ${timeout}ms`);
      
      if (!res.headersSent) {
        const error = new RequestTimeoutError(`请求处理超时 (${timeout}ms)`);
        
        res.status(error.statusCode).json({
          code: error.statusCode,
          message: error.message,
          success: false,
          data: null,
          error: error.code,
          requestId: req.requestId,
          timestamp: new Date().toISOString()
        });
      }
    };
    
    timeoutId = setTimeout(onTimeout, timeout);
    
    req.on('aborted', () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      console.warn(`[连接中断] 方法: ${req.method}, 路径: ${req.path}`);
    });
    
    req.on('close', () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
    });
    
    const originalEnd = res.end.bind(res);
    res.end = (...args) => {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      return originalEnd(...args);
    };
    
    const originalSend = res.send.bind(res);
    res.send = (...args) => {
      if (isTimedOut && !res.headersSent) {
        console.warn(`[响应被忽略] 请求已超时，方法: ${req.method}, 路径: ${req.path}`);
        return res;
      }
      return originalSend(...args);
    };
    
    const originalJson = res.json.bind(res);
    res.json = (...args) => {
      if (isTimedOut && !res.headersSent) {
        console.warn(`[JSON响应被忽略] 请求已超时，方法: ${req.method}, 路径: ${req.path}`);
        return res;
      }
      return originalJson(...args);
    };
    
    res.setTimeout(timeout, () => {
      if (!res.headersSent && !res.writableEnded) {
        onTimeout();
      }
    });
    
    next();
  };
};

const createTimeout = (timeoutMs) => {
  return timeoutHandler(timeoutMs);
};

const shortTimeout = timeoutHandler(5000);
const mediumTimeout = timeoutHandler(15000);
const longTimeout = timeoutHandler(60000);

module.exports = {
  timeoutHandler,
  createTimeout,
  shortTimeout,
  mediumTimeout,
  longTimeout,
  RequestTimeoutError
};