// Custom error classes

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
    this.statusCode = 400;
  }
}

export class NotFoundError extends Error {
  constructor(message) {
    super(message);
    this.name = 'NotFoundError';
    this.statusCode = 404;
  }
}

export class UnauthorizedError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UnauthorizedError';
    this.statusCode = 401;
  }
}

export class ForbiddenError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ForbiddenError';
    this.statusCode = 403;
  }
}

export class ConflictError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ConflictError';
    this.statusCode = 409;
  }
}

// Centralized error handling middleware
export const errorHandler = (err, req, res, next) => {
  // Default to 500 Internal Server Error
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';
  
  // Log error details
  if (process.env.NODE_ENV === 'development') {
    console.error(`[ERROR] ${err.name}: ${message}`);
    console.error('Stack trace:', err.stack);
    console.error('Request:', {
      method: req.method,
      path: req.path,
      body: req.body,
      params: req.params,
      query: req.query
    });
  } else {
    // In production, log less verbose information
    console.error(`[ERROR] ${err.name}: ${message}`);
  }
  
  // Prepare error response
  const errorResponse = {
    error: {
      message,
      type: err.name || 'Error'
    }
  };
  
  // Include stack trace only in development mode
  if (process.env.NODE_ENV === 'development') {
    errorResponse.error.stack = err.stack;
  }
  
  // Send error response
  res.status(statusCode).json(errorResponse);
};

// 404 Not Found handler for undefined routes
export const notFoundHandler = (req, res, next) => {
  const error = new NotFoundError(`Route ${req.method} ${req.path} not found`);
  next(error);
};

// Async error wrapper to catch errors in async route handlers
export const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
