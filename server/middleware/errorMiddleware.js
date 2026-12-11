function notFoundHandler(req, res) {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // Multer file size or validation error
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      message: 'Uploaded file exceeds maximum allowed size.',
    });
  }

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      message: 'Database validation failed.',
      errors: Object.values(err.errors).map((e) => e.message),
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      message: 'A duplicate record already exists.',
    });
  }

  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) {
    console.error('[Server Error]', err);
  }

  res.status(statusCode).json({
    message: err.message || 'An unexpected server error occurred.',
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};

