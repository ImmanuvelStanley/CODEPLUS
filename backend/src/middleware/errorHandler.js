/**
 * Centralized error handling middleware.
 * Catches all errors and returns a standardized JSON response.
 */
const errorHandler = (err, req, res, _next) => {
  console.error(`[ERROR] ${err.message}`);
  if (err.stack && process.env.NODE_ENV === 'development') {
    console.error(err.stack);
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode === 500
      ? 'An internal server error occurred. Please try again later.'
      : err.message;

  res.status(statusCode).json({
    success: false,
    error: message,
  });
};

module.exports = { errorHandler };
