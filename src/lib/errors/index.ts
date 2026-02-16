// Re-export all error classes
import { AppError as AppErrorClass } from "./AppError";
export { AppError } from "./AppError";
export { ValidationError } from "./ValidationError";
export { ServiceError, type ServiceErrorCode } from "./ServiceError";

// Re-export RepositoryError from repositories
export { RepositoryError } from "@/lib/repositories/errors";

/**
 * Type guard to check if an error is an AppError
 */
export function isAppError(error: unknown): error is AppErrorClass {
  return error instanceof AppErrorClass;
}

/**
 * Get a user-friendly error message from any error
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === "string") {
    return error;
  }
  return "An unexpected error occurred";
}

/**
 * Get error code from any error
 */
export function getErrorCode(error: unknown): string {
  if (isAppError(error)) {
    return error.code;
  }
  return "UNKNOWN_ERROR";
}
