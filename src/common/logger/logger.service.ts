import { Injectable, Logger, LoggerService as NestLoggerService, Scope } from '@nestjs/common';

/**
 * LoggerService wraps the built-in NestJS Logger to provide structured,
 * context-aware logging throughout the application.
 *
 * Why this exists:
 *   - Prevents raw console.log usage across the codebase
 *   - Ensures every log line carries a consistent context name
 *   - Makes it easy to swap the underlying logger (e.g. to Pino or Winston)
 *     in a single place without touching call sites
 */
@Injectable({ scope: Scope.TRANSIENT })
export class LoggerService implements NestLoggerService {
  private readonly logger: Logger;

  constructor() {
    this.logger = new Logger('SailorScaler');
  }

  /**
   * Sets the context label that appears on every log line.
   *
   * @param context - Name of the class/module using this logger.
   */
  public setContext(context: string): void {
    (this.logger as any).context = context;
  }

  /**
   * Logs an informational message.
   *
   * @param message - Human-readable message.
   * @param context - Optional override context.
   */
  public log(message: string, context?: string): void {
    this.logger.log(message, context);
  }

  /**
   * Logs a warning message.
   *
   * @param message - Human-readable warning.
   * @param context - Optional override context.
   */
  public warn(message: string, context?: string): void {
    this.logger.warn(message, context);
  }

  /**
   * Logs an error message, optionally with a stack trace.
   *
   * @param message - Human-readable error.
   * @param trace - Stack trace string.
   * @param context - Optional override context.
   */
  public error(message: string, trace?: string, context?: string): void {
    this.logger.error(message, trace, context);
  }

  /**
   * Logs a debug message (only shown in development mode).
   *
   * @param message - Debug detail.
   * @param context - Optional override context.
   */
  public debug(message: string, context?: string): void {
    this.logger.debug(message, context);
  }

  /**
   * Logs a verbose message for fine-grained tracing.
   *
   * @param message - Verbose detail.
   * @param context - Optional override context.
   */
  public verbose(message: string, context?: string): void {
    this.logger.verbose(message, context);
  }
}
