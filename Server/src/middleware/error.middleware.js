const AppError = require('../utils/AppError');

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let statusCode = 500;
  let message = 'Internal Server Error';
  const errors = [];

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid resource ID';
  } else if (err.code === 11000) {
    statusCode = 409;
    message = 'Resource already exists';
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON payload';
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Invalid or expired authentication token';
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    Object.values(err.errors || {}).forEach((fieldError) => {
      errors.push({ field: fieldError.path, message: fieldError.message });
    });
  }

  const payload = {
    success: false,
    message,
    errors,
  };

  if (process.env.NODE_ENV !== 'production' && statusCode === 500) {
    // Log full server errors outside production for debugging without leaking stack traces in prod responses
    // eslint-disable-next-line no-console
    console.error(err);
  }

  return res.status(statusCode).json(payload);
};

module.exports = errorHandler;
