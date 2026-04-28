class ApiResponse {
  constructor(code, message, data = null, options = {}) {
    this.code = code;
    this.message = message;
    this.success = code >= 200 && code < 400;
    this.data = data;
    this.error = options.error || null;
    this.errors = options.errors || null;
    this.requestId = options.requestId || null;
    this.timestamp = new Date().toISOString();
  }

  static success(data, message = '操作成功', options = {}) {
    return new ApiResponse(200, message, data, options);
  }

  static created(data, message = '创建成功', options = {}) {
    return new ApiResponse(201, message, data, options);
  }

  static noContent(message = '删除成功', options = {}) {
    return new ApiResponse(204, message, null, options);
  }

  static error(code, message, options = {}) {
    return new ApiResponse(code, message, null, options);
  }

  static badRequest(message = '请求参数错误', options = {}) {
    return new ApiResponse(400, message, null, options);
  }

  static unauthorized(message = '未授权', options = {}) {
    return new ApiResponse(401, message, null, options);
  }

  static forbidden(message = '禁止访问', options = {}) {
    return new ApiResponse(403, message, null, options);
  }

  static notFound(message = '资源不存在', options = {}) {
    return new ApiResponse(404, message, null, options);
  }

  static conflict(message = '资源冲突', options = {}) {
    return new ApiResponse(409, message, null, options);
  }

  static internalError(message = '服务器内部错误', options = {}) {
    return new ApiResponse(500, message, null, options);
  }

  toJSON() {
    const response = {
      code: this.code,
      message: this.message,
      success: this.success,
      data: this.data,
      timestamp: this.timestamp
    };

    if (this.error) {
      response.error = this.error;
    }

    if (this.errors && this.errors.length > 0) {
      response.errors = this.errors;
    }

    if (this.requestId) {
      response.requestId = this.requestId;
    }

    return response;
  }
}

const sendResponse = (res, apiResponse) => {
  const statusCode = apiResponse.code;
  const responseData = apiResponse.toJSON();
  
  if (res.req && res.req.requestId) {
    responseData.requestId = res.req.requestId;
  }
  
  res.status(statusCode).json(responseData);
};

const sendSuccess = (res, data, message = '操作成功') => {
  const response = ApiResponse.success(data, message);
  sendResponse(res, response);
};

const sendCreated = (res, data, message = '创建成功') => {
  const response = ApiResponse.created(data, message);
  sendResponse(res, response);
};

const sendError = (res, code, message, options = {}) => {
  const response = ApiResponse.error(code, message, options);
  sendResponse(res, response);
};

module.exports = {
  ApiResponse,
  sendResponse,
  sendSuccess,
  sendCreated,
  sendError
};