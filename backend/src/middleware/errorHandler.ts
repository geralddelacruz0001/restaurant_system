import type { ErrorRequestHandler } from "express";
import { AppError } from "../errors";

export const errorHandler: ErrorRequestHandler = (
  error,
  _req,
  res,
  _next
) => {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
      code: error.code
    });
    return;
  }

  // Keep internal error details out of API responses.
  console.error("Unhandled backend error:", error);

  res.status(500).json({
    success: false,
    message: "Internal server error.",
    code: "INTERNAL_SERVER_ERROR"
  });
};
