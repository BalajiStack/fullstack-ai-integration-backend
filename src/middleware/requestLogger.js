/**
 * Request logging middleware
 * @param {Object} logger - Winston logger instance
 */
const requestLogger = (logger) => {
  return (req, res, next) => {
    const start = Date.now();
    
    // Capture response data
    const originalSend = res.send;
    let responseBody;
    
    res.send = function(body) {
      responseBody = body;
      return originalSend.call(this, body);
    };
    
    // Log when response finishes
    res.on('finish', () => {
      const duration = Date.now() - start;
      
      const logData = {
        timestamp: new Date().toISOString(),
        method: req.method,
        url: req.originalUrl,
        status: res.statusCode,
        duration: `${duration}ms`,
        ip: req.ip || req.connection.remoteAddress,
        userAgent: req.get('user-agent'),
        userId: req.user?._id || 'anonymous',
        contentType: req.get('content-type'),
        contentLength: req.get('content-length') || 0,
        responseSize: res.get('content-length') || 0
      };
      
      // Log based on status code
      if (res.statusCode >= 400) {
        logger.warn('Request failed', logData);
      } else {
        logger.info('Request completed', logData);
      }
      
      // Log request/response bodies in development for debugging
      if (process.env.NODE_ENV === 'development' && duration > 1000) {
        logger.debug('Slow request', {
          ...logData,
          requestBody: req.body,
          responseBody: typeof responseBody === 'string' 
            ? responseBody.substring(0, 500) 
            : responseBody
        });
      }
    });
    
    next();
  };
};

module.exports = requestLogger;