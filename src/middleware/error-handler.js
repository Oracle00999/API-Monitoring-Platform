const { logger } = require("../config/logger");

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err.statusCode || 500;
  const logLevel = statusCode >= 500 ? "error" : "warn";

  logger[logLevel](
    {
      err,
      method: req.method,
      path: req.originalUrl,
      statusCode,
    },
    statusCode >= 500 ? "Unhandled request error" : "Request rejected"
  );

  return res.status(statusCode).json({
    error: {
      message: err.message || "Internal server error",
    },
  });
};

module.exports = { errorHandler };
