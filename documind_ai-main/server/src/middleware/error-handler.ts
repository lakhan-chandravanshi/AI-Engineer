import type { ErrorRequestHandler } from "express";
import multer from "multer";
import { ZodError } from "zod";
import { AuthError } from "../errors/auth-error.js";
import { AnalysisError } from "../errors/analysis-error.js";
import { NotFoundError } from "../errors/not-found-error.js";
import { UploadError } from "../errors/upload-error.js";
import type { ApiResponse } from "../types/api.js";

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const isMulterError = error instanceof multer.MulterError;
  let statusCode = 500;
  let message = "Internal server error";
  let details: unknown;

  if (error instanceof ZodError) {
    statusCode = 400;
    message = "Request validation failed";
    details = error.issues.map(({ path, code, message: issueMessage }) => ({
      path,
      code,
      message: issueMessage,
    }));
  } else if (
    error instanceof AuthError ||
    error instanceof AnalysisError ||
    error instanceof NotFoundError ||
    error instanceof UploadError
  ) {
    statusCode = error.statusCode;
    message = error.message;
    if (error instanceof AnalysisError || error instanceof NotFoundError) {
      details = error.details;
    }
  } else if (isMulterError) {
    statusCode = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    message =
      error.code === "LIMIT_FILE_SIZE"
        ? "File exceeds the maximum allowed size"
        : "Upload rejected: file count or multipart fields exceed the allowed limits";
  }

  const response: ApiResponse<never> = {
    success: false,
    error: {
      message,
      ...(details !== undefined ? { details } : {}),
    },
  };

  if (statusCode === 500) {
    console.error("Unhandled request error:", error);
  }

  res.status(statusCode).json(response);
};
