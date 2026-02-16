/**
 * Structured logging utility
 *
 * In development, logs to console.
 * In production, this could integrate with external logging services.
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

interface LogContext {
  [key: string]: unknown;
}

interface LogEntry {
  level: LogLevel;
  message: string;
  context?: LogContext;
  timestamp: string;
}

function createLogEntry(
  level: LogLevel,
  message: string,
  context?: LogContext
): LogEntry {
  return {
    level,
    message,
    context,
    timestamp: new Date().toISOString(),
  };
}

function formatLog(entry: LogEntry): string {
  const contextStr = entry.context
    ? ` ${JSON.stringify(entry.context)}`
    : "";
  return `[${entry.timestamp}] [${entry.level.toUpperCase()}] ${entry.message}${contextStr}`;
}

class Logger {
  private isProduction = process.env.NODE_ENV === "production";

  debug(message: string, context?: LogContext) {
    if (this.isProduction) return;

    const entry = createLogEntry("debug", message, context);
    console.debug(formatLog(entry));
  }

  info(message: string, context?: LogContext) {
    const entry = createLogEntry("info", message, context);

    if (!this.isProduction) {
      console.info(formatLog(entry));
    }

    // In production, could send to external service
    // sendToLoggingService(entry);
  }

  warn(message: string, context?: LogContext) {
    const entry = createLogEntry("warn", message, context);
    console.warn(formatLog(entry));

    // In production, could send to external service
    // sendToLoggingService(entry);
  }

  error(message: string, error?: Error, context?: LogContext) {
    const entry = createLogEntry("error", message, {
      ...context,
      error: error
        ? {
            name: error.name,
            message: error.message,
            stack: error.stack,
          }
        : undefined,
    });

    console.error(formatLog(entry));

    // In production, could send to Sentry
    // Sentry.captureException(error, { extra: context });
  }
}

export const logger = new Logger();
