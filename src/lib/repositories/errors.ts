export class RepositoryError extends Error {
  public readonly code: string;
  public readonly table: string;
  public readonly operation: string;
  public readonly originalError?: Error;

  constructor(options: {
    message: string;
    code: string;
    table: string;
    operation: string;
    originalError?: Error;
  }) {
    super(options.message);
    this.name = "RepositoryError";
    this.code = options.code;
    this.table = options.table;
    this.operation = options.operation;
    this.originalError = options.originalError;
  }

  static notFound(table: string, id: string): RepositoryError {
    return new RepositoryError({
      message: `Record not found in ${table} with id: ${id}`,
      code: "NOT_FOUND",
      table,
      operation: "find",
    });
  }

  static unauthorized(table: string, operation: string): RepositoryError {
    return new RepositoryError({
      message: `Unauthorized ${operation} on ${table}`,
      code: "UNAUTHORIZED",
      table,
      operation,
    });
  }

  static validationFailed(table: string, operation: string, details: string): RepositoryError {
    return new RepositoryError({
      message: `Validation failed for ${operation} on ${table}: ${details}`,
      code: "VALIDATION_FAILED",
      table,
      operation,
    });
  }

  static fromSupabaseError(
    error: { message: string; code?: string },
    table: string,
    operation: string
  ): RepositoryError {
    return new RepositoryError({
      message: error.message,
      code: error.code || "SUPABASE_ERROR",
      table,
      operation,
      originalError: error instanceof Error ? error : new Error(error.message),
    });
  }
}

export type Result<T> =
  | { data: T; error: null }
  | { data: null; error: RepositoryError };
