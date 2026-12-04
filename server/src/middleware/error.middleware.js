// ============================================
// error.middleware.js - Global Error Handling
// ============================================

// Middleware function (Express.js: Middleware)
export const notFoundHandler = (req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`, // Template literal (JS Essentials: Template Literals)
  });
};

// Global error handler (Express.js: Error Handling)
export const errorHandler = (err, req, res, next) => {
  console.error('Error:', err.message);

  const statusCode = err.statusCode
    || (err.name === 'CastError' ? 400 : null)
    || (err.name === 'ValidationError' ? 400 : null)
    || (err.type === 'entity.parse.failed' ? 400 : null)
    || 500;

  res.status(statusCode).json({
    success: false,
    message: statusCode === 500
      ? 'Something went wrong on the server.'
      : err.message || 'Invalid request.',
  });
};
