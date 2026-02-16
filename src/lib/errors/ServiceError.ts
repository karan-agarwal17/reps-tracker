import { AppError } from "./AppError";

/**
 * Error codes for service layer errors
 */
export type ServiceErrorCode =
  | "NOT_AUTHENTICATED"
  | "NOT_AUTHORIZED"
  | "RESOURCE_NOT_FOUND"
  | "CONFLICT"
  | "INVALID_INPUT"
  | "EXTERNAL_SERVICE_ERROR"
  | "INTERNAL_ERROR";

/**
 * Error thrown by service layer
 */
export class ServiceError extends AppError {
  public readonly service: string;
  public readonly operation: string;
  public readonly originalError?: Error;

  constructor(
    message: string,
    code: ServiceErrorCode,
    options: {
      service: string;
      operation: string;
      originalError?: Error;
      context?: Record<string, unknown>;
    }
  ) {
    super(message, code, options.context);
    this.name = "ServiceError";
    this.service = options.service;
    this.operation = options.operation;
    this.originalError = options.originalError;
  }

  static notAuthenticated(service: string, operation: string): ServiceError {
    return new ServiceError("User is not authenticated", "NOT_AUTHENTICATED", {
      service,
      operation,
    });
  }

  static notAuthorized(service: string, operation: string): ServiceError {
    return new ServiceError("User is not authorized for this operation", "NOT_AUTHORIZED", {
      service,
      operation,
    });
  }

  static notFound(service: string, operation: string, resource: string): ServiceError {
    return new ServiceError(`${resource} not found`, "RESOURCE_NOT_FOUND", {
      service,
      operation,
      context: { resource },
    });
  }

  static conflict(service: string, operation: string, message: string): ServiceError {
    return new ServiceError(message, "CONFLICT", {
      service,
      operation,
    });
  }

  static fromError(error: Error, service: string, operation: string): ServiceError {
    return new ServiceError(error.message, "INTERNAL_ERROR", {
      service,
      operation,
      originalError: error,
    });
  }
}
