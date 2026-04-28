class ApiResponse {
  constructor(code, message, data = null) {
    this.code = code;
    this.message = message;
    this.data = data;
    this.timestamp = new Date().toISOString();
  }

  static success(data, message = '操作成功') {
    return new ApiResponse(200, message, data);
  }

  static created(data, message = '创建成功') {
    return new ApiResponse(201, message, data);
  }

  static error(code, message) {
    return new ApiResponse(code, message);
  }
}

const sendResponse = (res, apiResponse) => {
  res.status(apiResponse.code).json({
    code: apiResponse.code,
    message: apiResponse.message,
    data: apiResponse.data,
    timestamp: apiResponse.timestamp
  });
};

module.exports = {
  ApiResponse,
  sendResponse
};