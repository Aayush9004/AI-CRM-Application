import { ApiError } from "../utils/ApiError.js";
import { env } from "../config/env.js";

export const notFoundHandler = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

export const errorHandler = (err, req, res, next) => {
  let error = err;

  // If not an instance of ApiError, convert it
  if (!(error instanceof ApiError)) {
    const statusCode =
      error.statusCode || (error.name === "ValidationError" ? 400 : 500);
    const message = error.message || "Internal server error";
    error = new ApiError(statusCode, message, error.errors || [], err.stack);
  }

  // Handle Mongoose Bad ObjectId (CastError)
  if (err.name === "CastError") {
    error = ApiError.badRequest(`Invalid resource ID format: ${err.value}`);
  }

  // Handle Mongoose duplicate key error (code 11000)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    error = ApiError.conflict(
      `A record with that ${field} already exists.`
    );
  }

  // Handle Mongoose validation errors
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    error = ApiError.badRequest(messages.join(". "), messages);
  }

  // Handle JWT errors
  if (err.name === "JsonWebTokenError") {
    error = ApiError.unauthorized("Invalid authorization token");
  }
  if (err.name === "TokenExpiredError") {
    error = ApiError.unauthorized("Authorization token has expired");
  }

  const response = {
    success: false,
    message: error.message || "Something went wrong",
    ...(error.errors?.length ? { errors: error.errors } : {}),
    ...(env.nodeEnv === "development" ? { stack: error.stack } : {}),
  };

  res.status(error.statusCode || 500).json(response);
};
