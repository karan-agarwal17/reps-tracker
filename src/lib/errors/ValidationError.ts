import { AppError } from "./AppError";

/**
 * Error thrown when validation fails
 */
export class ValidationError extends AppError {
  public readonly field?: string;
  public readonly details?: string[];

  constructor(
    message: string,
    options?: {
      field?: string;
      details?: string[];
      context?: Record<string, unknown>;
    }
  ) {
    super(message, "VALIDATION_ERROR", options?.context);
    this.name = "ValidationError";
    this.field = options?.field;
    this.details = options?.details;
  }

  static fromZodError(zodError: { issues: Array<{ message: string; path: (string | number)[] }> }): ValidationError {
    const messages = zodError.issues.map((issue) => issue.message);
    const field = zodError.issues[0]?.path.join(".");

    return new ValidationError(messages.join(", "), {
      field,
      details: messages,
    });
  }
}
