import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Base exception for all SailorScaler-specific errors.
 *
 * Extending a custom base class lets us:
 *   - Filter SailorScaler errors distinctly in exception filters
 *   - Attach domain-specific error codes for client consumption
 *   - Avoid scattering raw `HttpException` construction across the codebase
 */
export class SailorScalerException extends HttpException {
  /**
   * @param message - Human-readable error description.
   * @param statusCode - HTTP status code to return.
   * @param errorCode - Optional machine-readable error code (e.g. "CONFIG_NOT_FOUND").
   */
  constructor(
    message: string,
    statusCode: HttpStatus = HttpStatus.INTERNAL_SERVER_ERROR,
    public readonly errorCode?: string,
  ) {
    super({ message, errorCode, statusCode }, statusCode);
  }
}

/**
 * Thrown when the config.yaml file is missing or unreadable.
 */
export class ConfigFileNotFoundException extends SailorScalerException {
  constructor(filePath: string) {
    super(
      `Configuration file not found at path: ${filePath}`,
      HttpStatus.INTERNAL_SERVER_ERROR,
      'CONFIG_NOT_FOUND',
    );
  }
}

/**
 * Thrown when the config.yaml is malformed or fails schema validation.
 */
export class ConfigValidationException extends SailorScalerException {
  constructor(details: string) {
    super(
      `Configuration validation failed: ${details}`,
      HttpStatus.INTERNAL_SERVER_ERROR,
      'CONFIG_VALIDATION_FAILED',
    );
  }
}

/**
 * Thrown when a requested node does not exist in the configuration.
 */
export class NodeNotFoundException extends SailorScalerException {
  constructor(nodeId: string) {
    super(
      `Node "${nodeId}" is not defined in configuration.`,
      HttpStatus.NOT_FOUND,
      'NODE_NOT_FOUND',
    );
  }
}

/**
 * Thrown when a requested service does not exist in the configuration.
 */
export class ServiceNotFoundException extends SailorScalerException {
  constructor(serviceName: string) {
    super(
      `Service "${serviceName}" is not defined in configuration.`,
      HttpStatus.NOT_FOUND,
      'SERVICE_NOT_FOUND',
    );
  }
}

/**
 * Thrown when a Wake-on-LAN operation fails.
 */
export class WakeOnLanException extends SailorScalerException {
  constructor(mac: string, reason: string) {
    super(
      `Failed to send Wake-on-LAN packet to MAC ${mac}: ${reason}`,
      HttpStatus.INTERNAL_SERVER_ERROR,
      'WOL_FAILED',
    );
  }
}

/**
 * Thrown when a node does not become healthy within the configured timeout.
 */
export class NodeWakeTimeoutException extends SailorScalerException {
  constructor(nodeId: string, timeoutSeconds: number) {
    super(
      `Node "${nodeId}" did not become healthy within ${timeoutSeconds}s.`,
      HttpStatus.GATEWAY_TIMEOUT,
      'NODE_WAKE_TIMEOUT',
    );
  }
}
