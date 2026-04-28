const requestLogger = (req, res, next) => {
  const startTime = Date.now();
  const { method, originalUrl, ip, headers } = req;
  
  console.log(`[${new Date().toISOString()}] ${method} ${originalUrl}`);
  console.log(`  IP: ${ip}`);
  console.log(`  User-Agent: ${headers['user-agent'] || 'N/A'}`);
  console.log(`  Content-Type: ${headers['content-type'] || 'N/A'}`);
  
  const originalSend = res.send.bind(res);
  res.send = (body) => {
    const endTime = Date.now();
    const duration = endTime - startTime;
    const statusCode = res.statusCode;
    
    let logLevel = 'INFO';
    if (statusCode >= 400 && statusCode < 500) {
      logLevel = 'WARN';
    } else if (statusCode >= 500) {
      logLevel = 'ERROR';
    }
    
    console.log(`[${logLevel}] ${method} ${originalUrl} - ${statusCode} (${duration}ms)`);
    
    return originalSend(body);
  };
  
  next();
};

module.exports = requestLogger;