const { UnauthorizedError, ForbiddenError } = require('../utils/errorTypes');

const ADMIN_TOKEN = 'admin-secret-token-12345';
const USER_TOKEN = 'user-secret-token-12345';

const tokens = {
  [ADMIN_TOKEN]: { role: 'admin', permissions: ['create', 'read', 'update', 'delete'] },
  [USER_TOKEN]: { role: 'user', permissions: ['create', 'read', 'update'] }
};

const extractToken = (req) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }
  if (req.headers['x-api-key']) {
    return req.headers['x-api-key'];
  }
  if (req.query.token) {
    return req.query.token;
  }
  return null;
};

const authenticate = (req, res, next) => {
  try {
    const token = extractToken(req);
    
    if (!token) {
      return next(new UnauthorizedError('缺少认证令牌，请在请求头中添加 Authorization: Bearer <token>'));
    }
    
    const user = tokens[token];
    if (!user) {
      return next(new UnauthorizedError('无效的认证令牌'));
    }
    
    req.user = user;
    req.token = token;
    next();
  } catch (err) {
    next(err);
  }
};

const requirePermission = (permission) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError('用户未认证'));
    }
    
    if (!req.user.permissions.includes(permission)) {
      return next(new ForbiddenError(`用户角色 ${req.user.role} 没有 ${permission} 权限`));
    }
    
    next();
  };
};

const optionalAuth = (req, res, next) => {
  try {
    const token = extractToken(req);
    if (token && tokens[token]) {
      req.user = tokens[token];
      req.token = token;
    }
    next();
  } catch (err) {
    next();
  }
};

module.exports = {
  authenticate,
  requirePermission,
  optionalAuth,
  ADMIN_TOKEN,
  USER_TOKEN
};