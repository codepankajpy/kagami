/**
 * Centralized Error Handling Middleware
 */

/**
 * Custom API Error class
 */
class ApiError extends Error {
  constructor(statusCode, message, isOperational = true, stack = '') {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    
    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

/**
 * Error handler middleware
 * Catches all errors and sends appropriate response
 */
const errorHandler = (err, req, res, next) => {
  let { statusCode, message } = err;
  
  // Default to 500 if no status code is provided
  statusCode = statusCode || 500;
  
  // Log error details
  console.error('Error occurred:', {
    message: err.message,
    statusCode: statusCode,
    stack: err.stack,
    path: req.path,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  // Prepare error response
  const response = {
    success: false,
    error: message || 'Internal Server Error',
    statusCode: statusCode,
    timestamp: new Date().toISOString(),
    path: req.path
  };

  // Include stack trace in development mode
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

/**
 * Handle 404 Not Found errors
 */
const notFoundHandler = (req, res, next) => {
  const error = new ApiError(
    404, 
    `Route not found: ${req.method} ${req.path}`
  );
  next(error);
};

/**
 * Async error wrapper
 * Wraps async route handlers to catch errors automatically
 */
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * Validation error handler
 * Specifically handles validation errors
 */
const validationErrorHandler = (err, req, res, next) => {
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: 'Validation Error',
      details: err.message,
      timestamp: new Date().toISOString()
    });
  }
  next(err);
};

/**
 * Handle specific error types
 */
const handleSpecificErrors = (err, req, res, next) => {
  // Handle JSON parsing errors
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      error: 'Invalid JSON format in request body',
      timestamp: new Date().toISOString()
    });
  }

  // Handle timeout errors
  if (err.code === 'ETIMEDOUT') {
    return res.status(408).json({
      success: false,
      error: 'Request timeout',
      timestamp: new Date().toISOString()
    });
  }

  // Handle payload too large
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      error: 'Request payload too large',
      timestamp: new Date().toISOString()
    });
  }

  next(err);
};

/**
 * Create a new API Error
 */
const createError = (statusCode, message) => {
  return new ApiError(statusCode, message);
};

module.exports = {
  ApiError,
  errorHandler,
  notFoundHandler,
  asyncHandler,
  validationErrorHandler,
  handleSpecificErrors,
  createError
};
