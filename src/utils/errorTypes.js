class BaseError extends Error {
  constructor(message, statusCode, code, details = null) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

class BadRequestError extends BaseError {
  constructor(message = '请求参数错误', details = null) {
    super(message, 400, 'BAD_REQUEST', details);
  }
}

class ValidationError extends BaseError {
  constructor(message = '参数校验失败', errors = null, details = null) {
    super(message, 400, 'VALIDATION_ERROR', details);
    this.errors = errors;
  }
}

class UnauthorizedError extends BaseError {
  constructor(message = '未授权访问', details = null) {
    super(message, 401, 'UNAUTHORIZED', details);
  }
}

class ForbiddenError extends BaseError {
  constructor(message = '禁止访问', details = null) {
    super(message, 403, 'FORBIDDEN', details);
  }
}

class NotFoundError extends BaseError {
  constructor(message = '资源不存在', details = null) {
    super(message, 404, 'NOT_FOUND', details);
  }
}

class MethodNotAllowedError extends BaseError {
  constructor(message = '方法不允许', allowedMethods = []) {
    super(message, 405, 'METHOD_NOT_ALLOWED');
    this.allowedMethods = allowedMethods;
  }
}

class ConflictError extends BaseError {
  constructor(message = '资源冲突', details = null) {
    super(message, 409, 'CONFLICT', details);
  }
}

class PayloadTooLargeError extends BaseError {
  constructor(message = '请求体过大', details = null) {
    super(message, 413, 'PAYLOAD_TOO_LARGE', details);
  }
}

class UnsupportedMediaTypeError extends BaseError {
  constructor(message = '不支持的媒体类型', details = null) {
    super(message, 415, 'UNSUPPORTED_MEDIA_TYPE', details);
  }
}

class TooManyRequestsError extends BaseError {
  constructor(message = '请求过于频繁', retryAfter = null, details = null) {
    super(message, 429, 'TOO_MANY_REQUESTS', details);
    this.retryAfter = retryAfter;
  }
}

class RequestTimeoutError extends BaseError {
  constructor(message = '请求超时', details = null) {
    super(message, 408, 'REQUEST_TIMEOUT', details);
  }
}

class InternalServerError extends BaseError {
  constructor(message = '服务器内部错误', details = null) {
    super(message, 500, 'INTERNAL_ERROR', details);
  }
}

class ServiceUnavailableError extends BaseError {
  constructor(message = '服务暂时不可用', retryAfter = null, details = null) {
    super(message, 503, 'SERVICE_UNAVAILABLE', details);
    this.retryAfter = retryAfter;
  }
}

class GatewayTimeoutError extends BaseError {
  constructor(message = '网关超时', details = null) {
    super(message, 504, 'GATEWAY_TIMEOUT', details);
  }
}

const createError = (statusCode, message, options = {}) => {
  const errorMap = {
    400: BadRequestError,
    401: UnauthorizedError,
    403: ForbiddenError,
    404: NotFoundError,
    405: MethodNotAllowedError,
    408: RequestTimeoutError,
    409: ConflictError,
    413: PayloadTooLargeError,
    415: UnsupportedMediaTypeError,
    429: TooManyRequestsError,
    500: InternalServerError,
    503: ServiceUnavailableError,
    504: GatewayTimeoutError
  };
  
  const ErrorClass = errorMap[statusCode] || InternalServerError;
  return new ErrorClass(message, options.details || null);
};

const httpStatusMessages = {
  200: '操作成功',
  201: '创建成功',
  202: '请求已接受',
  204: '删除成功',
  400: '请求参数错误',
  401: '未授权访问，请登录',
  403: '没有权限执行此操作',
  404: '您访问的资源不存在',
  405: '请求方法不允许',
  408: '请求超时，请重试',
  409: '资源冲突，请检查数据',
  413: '请求体过大，请减少数据量',
  415: '不支持的媒体类型',
  422: '请求参数格式错误',
  429: '请求过于频繁，请稍后再试',
  500: '服务器内部错误，请稍后重试',
  502: '网关错误',
  503: '服务暂时不可用，请稍后重试',
  504: '网关超时，请重试'
};

const getFriendlyMessage = (statusCode, defaultMessage = null) => {
  return httpStatusMessages[statusCode] || defaultMessage || '未知错误';
};

module.exports = {
  BaseError,
  BadRequestError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  MethodNotAllowedError,
  ConflictError,
  PayloadTooLargeError,
  UnsupportedMediaTypeError,
  TooManyRequestsError,
  RequestTimeoutError,
  InternalServerError,
  ServiceUnavailableError,
  GatewayTimeoutError,
  createError,
  httpStatusMessages,
  getFriendlyMessage
};