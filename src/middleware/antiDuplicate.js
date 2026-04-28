const crypto = require('crypto');
const { ConflictError, ForbiddenError } = require('../utils/errorTypes');

const requestStore = new Map();
const processingRequests = new Map();

const DEFAULT_CONFIG = {
  windowMs: 3000,
  maxRequests: 1,
  useBodyHash: true,
  useIdempotencyKey: true,
  idempotencyKeyHeader: 'Idempotency-Key',
  methods: ['POST', 'PUT', 'DELETE'],
  excludePaths: [],
  cleanupInterval: 60000
};

const config = { ...DEFAULT_CONFIG };

const generateRequestKey = (req, options = {}) => {
  const { useBodyHash = true } = options;
  const parts = [];
  
  parts.push(req.method);
  parts.push(req.path);
  parts.push(req.ip || req.connection?.remoteAddress || 'unknown');
  
  if (useBodyHash && req.body && Object.keys(req.body).length > 0) {
    const bodyStr = JSON.stringify(req.body);
    const bodyHash = crypto
      .createHash('md5')
      .update(bodyStr)
      .digest('hex');
    parts.push(bodyHash);
  }
  
  if (req.query && Object.keys(req.query).length > 0) {
    const queryStr = JSON.stringify(req.query);
    const queryHash = crypto
      .createHash('md5')
      .update(queryStr)
      .digest('hex');
    parts.push(queryHash);
  }
  
  return crypto
    .createHash('sha256')
    .update(parts.join(':'))
    .digest('hex');
};

const getIdempotencyKey = (req) => {
  return req.headers[config.idempotencyKeyHeader.toLowerCase()] || 
         req.headers['x-idempotency-key'] ||
         req.query.idempotencyKey ||
         req.query.idempotency_key;
};

const checkIdempotency = (req, res, next) => {
  const idempotencyKey = getIdempotencyKey(req);
  
  if (!idempotencyKey) {
    return next();
  }
  
  const clientId = req.ip || req.connection?.remoteAddress || 'unknown';
  const storeKey = `${clientId}:${idempotencyKey}`;
  
  if (processingRequests.has(storeKey)) {
    return next(new ConflictError('请求正在处理中，请稍后重试'));
  }
  
  const storedResponse = requestStore.get(storeKey);
  if (storedResponse) {
    const now = Date.now();
    if (now - storedResponse.timestamp < config.windowMs * 10) {
      console.log(`[幂等性] 重复请求已缓存: ${idempotencyKey}`);
      res.set('X-Idempotency-Key', idempotencyKey);
      res.set('X-Idempotency-Hit', 'true');
      return res.status(storedResponse.statusCode).json(storedResponse.data);
    }
  }
  
  processingRequests.set(storeKey, true);
  
  const originalJson = res.json.bind(res);
  res.json = (data) => {
    requestStore.set(storeKey, {
      statusCode: res.statusCode,
      data,
      timestamp: Date.now()
    });
    processingRequests.delete(storeKey);
    
    res.set('X-Idempotency-Key', idempotencyKey);
    res.set('X-Idempotency-Hit', 'false');
    
    return originalJson(data);
  };
  
  next();
};

const antiDuplicate = (options = {}) => {
  const mergedConfig = { ...config, ...options };
  
  return (req, res, next) => {
    if (!mergedConfig.methods.includes(req.method)) {
      return next();
    }
    
    const isExcluded = mergedConfig.excludePaths.some(path => {
      if (typeof path === 'string') {
        return req.path === path;
      }
      if (path instanceof RegExp) {
        return path.test(req.path);
      }
      return false;
    });
    
    if (isExcluded) {
      return next();
    }
    
    if (mergedConfig.useIdempotencyKey) {
      const idempotencyKey = getIdempotencyKey(req);
      if (idempotencyKey) {
        return checkIdempotency(req, res, next);
      }
    }
    
    const requestKey = generateRequestKey(req, { useBodyHash: mergedConfig.useBodyHash });
    const now = Date.now();
    
    const requestData = requestStore.get(requestKey);
    
    if (requestData) {
      const timeDiff = now - requestData.timestamp;
      
      if (timeDiff < mergedConfig.windowMs) {
        if (requestData.count >= mergedConfig.maxRequests) {
          const retryAfter = Math.ceil((mergedConfig.windowMs - timeDiff) / 1000);
          res.set('Retry-After', retryAfter);
          res.set('X-RateLimit-Remaining', 0);
          res.set('X-RateLimit-Reset', Math.ceil((now + mergedConfig.windowMs) / 1000));
          
          return next(new ForbiddenError(
            `请求过于频繁，请在 ${retryAfter} 秒后重试`
          ));
        }
        
        requestData.count += 1;
        requestData.timestamp = now;
        requestStore.set(requestKey, requestData);
        
        next();
      } else {
        requestStore.set(requestKey, {
          count: 1,
          timestamp: now
        });
        next();
      }
    } else {
      requestStore.set(requestKey, {
        count: 1,
        timestamp: now
      });
      next();
    }
  };
};

const cleanupStore = () => {
  const now = Date.now();
  const maxAge = config.windowMs * 10;
  
  for (const [key, value] of requestStore.entries()) {
    const age = now - (value.timestamp || value);
    if (age > maxAge) {
      requestStore.delete(key);
    }
  }
};

setInterval(cleanupStore, config.cleanupInterval);

const configure = (options) => {
  Object.assign(config, options);
};

const getStats = () => {
  return {
    totalRequestsInStore: requestStore.size,
    totalProcessingRequests: processingRequests.size,
    config: { ...config }
  };
};

const createWriteLock = () => {
  const locks = new Map();
  
  const acquireLock = (key) => {
    return new Promise((resolve, reject) => {
      const lock = locks.get(key);
      
      if (!lock) {
        locks.set(key, { isLocked: true, queue: [] });
        resolve(true);
      } else if (!lock.isLocked) {
        lock.isLocked = true;
        resolve(true);
      } else {
        lock.queue.push({ resolve, reject });
      }
    });
  };
  
  const releaseLock = (key) => {
    const lock = locks.get(key);
    
    if (!lock) return;
    
    if (lock.queue.length > 0) {
      const next = lock.queue.shift();
      next.resolve(true);
    } else {
      lock.isLocked = false;
    }
  };
  
  const withLock = async (key, fn) => {
    let acquired = false;
    try {
      acquired = await acquireLock(key);
      return await fn();
    } finally {
      if (acquired) {
        releaseLock(key);
      }
    }
  };
  
  return { acquireLock, releaseLock, withLock };
};

const writeLock = createWriteLock();

module.exports = {
  antiDuplicate,
  configure,
  getStats,
  writeLock,
  createWriteLock,
  generateRequestKey,
  getIdempotencyKey
};