const { ApiResponse, sendResponse } = require('../utils/response');
const { 
  BaseError, 
  InternalServerError,
  ValidationError,
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
  ConflictError
} = require('../utils/errorTypes');

const errorHandler = (err, req, res, next) => {
  console.error('========================================');
  console.error('[ERROR HANDLER]', new Date().toISOString());
  console.error('========================================');
  console.error('Request ID:', req.requestId || 'N/A');
  console.error('Method:', req.method);
  console.error('URL:', req.originalUrl);
  console.error('Error Type:', err.name);
  console.error('Error Message:', err.message);
  
  if (err.stack) {
    console.error('Stack Trace:', err.stack);
  }
  console.error('========================================');

  let apiResponse;

  if (err instanceof BaseError) {
    apiResponse = ApiResponse.error(err.statusCode, err.message, {
      error: err.code,
      errors: err.errors
    });
  } else if (err instanceof SyntaxError && err.status === 400) {
    apiResponse = ApiResponse.badRequest('JSON 格式错误: ' + err.message, {
      error: 'JSON_PARSE_ERROR'
    });
  } else if (err.type === 'entity.too.large') {
    apiResponse = ApiResponse.error(413, '请求体过大', {
      error: 'PAYLOAD_TOO_LARGE'
    });
  } else if (err.type === 'entity.parse.failed') {
    apiResponse = ApiResponse.badRequest('请求解析失败: ' + err.message, {
      error: 'PARSE_ERROR'
    });
  } else {
    const internalError = new InternalServerError(
      process.env.NODE_ENV === 'production' 
        ? '服务器内部错误，请稍后重试' 
        : err.message || '服务器内部错误'
    );
    apiResponse = ApiResponse.error(internalError.statusCode, internalError.message, {
      error: internalError.code
    });
  }

  sendResponse(res, apiResponse);
};

module.exports = errorHandler;