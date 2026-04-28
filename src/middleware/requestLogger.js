const getClientIp = (req) => {
  const forwardedFor = req.headers['x-forwarded-for'];
  if (forwardedFor) {
    const ips = forwardedFor.split(',');
    return ips[0].trim();
  }
  
  const realIp = req.headers['x-real-ip'];
  if (realIp) {
    return realIp;
  }
  
  const connection = req.connection || req.socket || req.raw;
  if (connection) {
    return connection.remoteAddress || 'unknown';
  }
  
  return req.ip || 'unknown';
};

const formatDuration = (ms) => {
  if (ms < 1000) {
    return `${ms}ms`;
  }
  return `${(ms / 1000).toFixed(2)}s`;
};

const requestLogger = (req, res, next) => {
  const startTime = process.hrtime();
  const timestamp = new Date().toISOString();
  const { method, originalUrl, path, headers, query, body } = req;
  const clientIp = getClientIp(req);
  const userAgent = headers['user-agent'] || 'N/A';
  const contentType = headers['content-type'] || 'N/A';
  const requestId = headers['x-request-id'] || Math.random().toString(36).substring(2, 15);
  
  req.requestId = requestId;
  
  console.log('========================================');
  console.log(`[REQUEST] ${timestamp}`);
  console.log(`  Request ID: ${requestId}`);
  console.log(`  Method: ${method}`);
  console.log(`  URL: ${originalUrl}`);
  console.log(`  Path: ${path}`);
  console.log(`  Client IP: ${clientIp}`);
  console.log(`  User-Agent: ${userAgent}`);
  console.log(`  Content-Type: ${contentType}`);
  
  if (query && Object.keys(query).length > 0) {
    console.log(`  Query Params: ${JSON.stringify(query, null, 2).split('\n').join('\n  ')}`);
  }
  
  if (body && Object.keys(body).length > 0) {
    const sensitiveFields = ['password', 'token', 'secret', 'authorization'];
    const sanitizedBody = { ...body };
    sensitiveFields.forEach(field => {
      if (sanitizedBody[field]) {
        sanitizedBody[field] = '***REDACTED***';
      }
    });
    
    console.log(`  Request Body: ${JSON.stringify(sanitizedBody, null, 2).split('\n').join('\n  ')}`);
  }
  
  console.log('========================================');
  
  res.on('finish', () => {
    const endTime = process.hrtime(startTime);
    const durationMs = Math.round((endTime[0] * 1000000000 + endTime[1]) / 1000000);
    const statusCode = res.statusCode;
    
    let logLevel = 'INFO';
    let logColor = '\x1b[32m';
    if (statusCode >= 400 && statusCode < 500) {
      logLevel = 'WARN';
      logColor = '\x1b[33m';
    } else if (statusCode >= 500) {
      logLevel = 'ERROR';
      logColor = '\x1b[31m';
    }
    
    const resetColor = '\x1b[0m';
    const responseTimestamp = new Date().toISOString();
    
    console.log('========================================');
    console.log(`${logColor}[RESPONSE ${logLevel}]${resetColor} ${responseTimestamp}`);
    console.log(`  Request ID: ${requestId}`);
    console.log(`  Status Code: ${logColor}${statusCode}${resetColor}`);
    console.log(`  Duration: ${formatDuration(durationMs)}`);
    console.log(`  Method: ${method}`);
    console.log(`  URL: ${originalUrl}`);
    console.log(`  Client IP: ${clientIp}`);
    
    if (res.getHeader('content-length')) {
      console.log(`  Content-Length: ${res.getHeader('content-length')} bytes`);
    }
    
    console.log('========================================');
  });
  
  res.on('close', () => {
    if (!res.writableEnded) {
      const endTime = process.hrtime(startTime);
      const durationMs = Math.round((endTime[0] * 1000000000 + endTime[1]) / 1000000);
      
      console.log('========================================');
      console.log(`\x1b[31m[CONNECTION CLOSED]\x1b[0m ${new Date().toISOString()}`);
      console.log(`  Request ID: ${requestId}`);
      console.log(`  Method: ${method}`);
      console.log(`  URL: ${originalUrl}`);
      console.log(`  Duration: ${formatDuration(durationMs)}`);
      console.log(`  Note: 连接被客户端提前关闭`);
      console.log('========================================');
    }
  });
  
  next();
};

module.exports = requestLogger;