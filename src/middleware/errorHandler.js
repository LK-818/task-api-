const { ApiResponse, sendResponse } = require('../utils/response');
const { BaseError, InternalServerError } = require('../utils/errorTypes');

const errorHandler = (err, req, res, next) => {
  console.error('错误:', {
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method
  });

  let errorResponse;
  let statusCode;

  if (err instanceof BaseError) {
    statusCode = err.statusCode;
    errorResponse = {
      code: err.code,
      message: err.message,
      errors: err.errors
    };
  } else {
    const internalError = new InternalServerError(err.message || '服务器内部错误');
    statusCode = internalError.statusCode;
    errorResponse = {
      code: internalError.code,
      message: internalError.message
    };
  }

  res.status(statusCode).json({
    code: statusCode,
    message: errorResponse.message,
    error: errorResponse.code,
    errors: errorResponse.errors,
    timestamp: new Date().toISOString()
  });
};

module.exports = errorHandler;