const { ForbiddenError, UnauthorizedError } = require('../utils/errorTypes');

const rateLimitStore = new Map();

const DEFAULT_CONFIG = {
  windowMs: 60000,
  max: 100,
  message: '请求过于频繁，请稍后再试',
  statusCode: 429,
  headers: true,
  standardHeaders: true,
  legacyHeaders: true,
  keyGenerator: (req) => {
    return req.ip || 
           req.headers['x-forwarded-for']?.split(',')[0] ||
           req.connection?.remoteAddress ||
           req.socket?.remoteAddress ||
           'unknown';
  },
  skip: () => false,
  skipSuccessfulRequests: false,
  skipFailedRequests: false,
  requestWasSuccessful: (req, res) => res.statusCode < 400,
  limitByMethod: true,
  limitByPath: false,
  customStore: null
};

const globalConfig = { ...DEFAULT_CONFIG };

const getStore = () => {
  return globalConfig.customStore || rateLimitStore;
};

const getClientKey = (req, options) => {
  let key = options.keyGenerator(req);
  
  if (options.limitByMethod) {
    key = `${key}:${req.method}`;
  }
  
  if (options.limitByPath) {
    key = `${key}:${req.path}`;
  }
  
  return key;
};

const formatTime = (ms) => {
  if (ms < 1000) {
    return `${ms}ms`;
  }
  if (ms < 60000) {
    return `${Math.ceil(ms / 1000)}秒`;
  }
  return `${Math.ceil(ms / 60000)}分钟`;
};

const rateLimiter = (options = {}) => {
  const config = { ...globalConfig, ...options };
  
  return (req, res, next) => {
    if (config.skip(req)) {
      return next();
    }
    
    const clientKey = getClientKey(req, config);
    const store = getStore();
    const now = Date.now();
    
    let clientData = store.get(clientKey);
    
    if (!clientData || (now - clientData.resetTime) >= config.windowMs) {
      clientData = {
        totalHits: 0,
        resetTime: now + config.windowMs,
        hits: {}
      };
    }
    
    const currentSecond = Math.floor(now / 1000);
    if (!clientData.hits[currentSecond]) {
      clientData.hits[currentSecond] = 0;
    }
    clientData.hits[currentSecond]++;
    clientData.totalHits++;
    
    for (const second of Object.keys(clientData.hits)) {
      if (parseInt(second) * 1000 < now - config.windowMs) {
        delete clientData.hits[second];
      }
    }
    
    store.set(clientKey, clientData);
    
    const remainingRequests = Math.max(0, config.max - clientData.totalHits);
    const resetTime = Math.ceil(clientData.resetTime / 1000);
    const retryAfter = Math.ceil((clientData.resetTime - now) / 1000;
    
    if (config.headers) {
      if (config.standardHeaders) {
        res.setHeader('X-RateLimit-Limit', config.max);
        res.setHeader('X-RateLimit-Remaining', remainingRequests);
        res.setHeader('X-RateLimit-Reset', resetTime);
      }
      
      if (config.legacyHeaders) {
        res.setHeader('X-RateLimit-Limit', config.max);
        res.setHeader('X-RateLimit-Remaining', remainingRequests);
        res.setHeader('X-RateLimit-Reset', resetTime);
      }
    }
    
    if (clientData.totalHits > config.max) {
      if (config.headers) {
        res.setHeader('Retry-After', Math.max(1, retryAfter));
      }
      
      const timeRemaining = formatTime(clientData.resetTime - now);
      
      const error = new ForbiddenError(
        `${config.message}。请在 ${timeRemaining} 后重试。`
      );
      error.statusCode = config.statusCode;
      error.code = 'RATE_LIMIT_EXCEEDED';
      
      console.warn(`[限流触发] IP: ${req.ip}, 路径: ${req.path}, 方法: ${req.method}, 已请求次数: ${clientData.totalHits}/${config.max}`);
      
      return next(error);
    }
    
    res.on('finish', () => {
      const isSuccess = config.requestWasSuccessful(req, res);
      
      if (config.skipSuccessfulRequests && isSuccess) {
        clientData.totalHits--;
        store.set(clientKey, clientData);
      }
      
      if (config.skipFailedRequests && !isSuccess) {
        clientData.totalHits--;
        store.set(clientKey, clientData);
      }
    });
    
    next();
  };
};

const createRateLimiter = (customOptions) => {
  return rateLimiter(customOptions);
};

const strictLimiter = rateLimiter({
  windowMs: 10000,
  max: 5,
  message: '请求过于频繁，请稍后再试'
});

const moderateLimiter = rateLimiter({
  windowMs: 60000,
  max: 100,
  message: '请求过于频繁，请稍后再试'
});

const slowLimiter = rateLimiter({
  windowMs: 60000,
  max: 500,
  message: '请求过于频繁，请稍后再试'
});

const cleanupStore = () => {
  const now = Date.now();
  const store = getStore();
  
  for (const [key, value] of store.entries()) {
    if (now - value.resetTime > globalConfig.windowMs * 2) {
      store.delete(key);
    }
  }
};

setInterval(cleanupStore, 60000);

const getStats = () => {
  const store = getStore();
  let totalClients = 0;
  let totalHits = 0;
  
  for (const value of store.values()) {
    totalClients++;
    totalHits += value.totalHits;
  }
  
  return {
    totalClients,
    totalHits,
    config: { ...globalConfig }
  };
};

const configure = (options) => {
  Object.assign(globalConfig, options);
};

module.exports = {
  rateLimiter,
  createRateLimiter,
  strictLimiter,
  moderateLimiter,
  slowLimiter,
  configure,
  getStats,
  cleanupStore
};