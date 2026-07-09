import { Injectable } from '@nestjs/common';
import { LoggerService } from '../common/logger/logger.service';
import { IHealthChecker } from './interfaces/health-checker.interface';

/**
 * HealthCheckerService will probe remote nodes to determine whether they are
 * reachable and ready to receive traffic.
 *
 * Why this exists:
 *   - When SailorScaler wakes the desktop PC via WoL, it must wait until
 *     the PC's services are ready before routing traffic to it.
 *   - This service encapsulates the probe logic so ScalerService can simply
 *     call `waitUntilHealthy()` without worrying about retry loops.
 *   - It is separate from the local /health endpoint, which only reports
 *     the status of THIS application.
 *
 * Phase 2 Status: STUB – method signatures and TODO comments only.
 */
@Injectable()
export class HealthCheckerService implements IHealthChecker {
  constructor(private readonly logger: LoggerService) {
    this.logger.setContext(HealthCheckerService.name);
  }

  /**
   * Checks whether a remote node is healthy by making an HTTP GET request
   * to `http://<address>:<port>/health` and expecting a 2xx response.
   *
   * TODO (Phase 3):
   *   - Use `node:http` or `axios` to perform the HTTP probe.
   *   - Handle ECONNREFUSED / ETIMEDOUT gracefully — return `false`, not throw.
   *   - Consider making the health path configurable per-service.
   *
   * @param address - Hostname or IP of the node to probe.
   * @param port    - Port to probe. Defaults to 80.
   * @returns `true` if the node returned a 2xx response, `false` otherwise.
   */
  public async isNodeHealthy(
    address: string,
    port: number = 80,
  ): Promise<boolean> {
    // TODO: Implement HTTP health probe
    this.logger.debug(`[STUB] isNodeHealthy called for ${address}:${port}`);
    return Promise.resolve(false);
  }

  /**
   * Repeatedly probes the remote node until it returns healthy or until
   * `timeoutSeconds` has elapsed.
   *
   * TODO (Phase 3):
   *   - Implement a polling loop using setInterval / Promise race.
   *   - Emit a log line for each failed probe attempt.
   *   - Return `false` (not throw) on timeout so the caller can decide
   *     whether to abort the scale-up or retry.
   *
   * @param address         - Hostname or IP of the node to probe.
   * @param timeoutSeconds  - Maximum time to wait before giving up.
   * @param intervalMs      - How frequently to probe. Defaults to 5000ms.
   * @param port            - Port to probe. Defaults to 80.
   * @returns `true` if the node became healthy within the timeout period.
   */
  public async waitUntilHealthy(
    address: string,
    timeoutSeconds: number,
    intervalMs: number = 5_000,
    port: number = 80,
  ): Promise<boolean> {
    // TODO: Implement polling loop with timeout
    this.logger.debug(
      `[STUB] waitUntilHealthy called for ${address}:${port} ` +
        `(timeout=${timeoutSeconds}s, interval=${intervalMs}ms)`,
    );
    return Promise.resolve(false);
  }
}
