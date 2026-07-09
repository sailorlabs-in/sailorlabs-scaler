import { Injectable } from '@nestjs/common';
import { LoggerService } from '../common/logger/logger.service';
import { ProxyService } from '../proxy/proxy.service';
import { ConfigService } from '../config/config.service';
import {
  ITrafficService,
  TrafficMode,
} from './interfaces/traffic.interface';

/**
 * TrafficService controls how HTTP traffic is distributed across nodes.
 *
 * Why this exists:
 *   - Separates the "how to forward a request" (ProxyService) from
 *     "how much of each request goes where" (TrafficService).
 *   - ScalerService calls TrafficService at a high level
 *     (e.g. "shift to secondary") without needing to know about weights.
 *   - The drain sequence (gradually moving traffic back) is encapsulated here
 *     so ScalerService can trigger it with a single awaited call.
 *
 * Phase 2 Status: STUB – method signatures and TODO comments only.
 */
@Injectable()
export class TrafficService implements ITrafficService {
  /**
   * Tracks the current routing mode per service.
   * Initialised to `primary-only` on startup.
   */
  private readonly modes: Map<string, TrafficMode> = new Map();

  constructor(
    private readonly proxyService: ProxyService,
    private readonly configService: ConfigService,
    private readonly logger: LoggerService,
  ) {
    this.logger.setContext(TrafficService.name);
  }

  /**
   * Routes all traffic for the given service to the primary (Pi) node.
   *
   * TODO (Phase 3):
   *   - Build an `IServiceRoutingConfig` with weight=1 on primary, weight=0 elsewhere.
   *   - Call `proxyService.updateRoutingConfig()` with the new config.
   *   - Set mode to `primary-only`.
   *
   * @param serviceName - Service to configure.
   */
  public async routeToPrimary(serviceName: string): Promise<void> {
    // TODO: Build routing config and delegate to ProxyService
    this.modes.set(serviceName, 'primary-only');
    this.logger.debug(`[STUB] routeToPrimary called for service "${serviceName}"`);
    return Promise.resolve();
  }

  /**
   * Shifts the majority of traffic for the service to the secondary node.
   *
   * TODO (Phase 3):
   *   - Look up primary and secondary endpoints from ConfigService.
   *   - Build an `IServiceRoutingConfig` with the given weights.
   *   - Call `proxyService.updateRoutingConfig()`.
   *   - Set mode to `scaled-out`.
   *
   * @param serviceName        - Service to configure.
   * @param primaryWeight      - Relative weight for the primary node (e.g. 1).
   * @param secondaryWeight    - Relative weight for the secondary node (e.g. 9).
   */
  public async routeToSecondary(
    serviceName: string,
    primaryWeight: number,
    secondaryWeight: number,
  ): Promise<void> {
    // TODO: Build weighted routing config and delegate to ProxyService
    this.modes.set(serviceName, 'scaled-out');
    this.logger.debug(
      `[STUB] routeToSecondary called for "${serviceName}" ` +
        `(primary=${primaryWeight}, secondary=${secondaryWeight})`,
    );
    return Promise.resolve();
  }

  /**
   * Gradually drains traffic from the secondary back to the primary.
   *
   * This is called when the system decides to scale down and shut off
   * the desktop. The drain prevents in-flight requests from being dropped.
   *
   * TODO (Phase 3):
   *   - Implement a step-based weight transition loop.
   *   - At each step, reduce secondary weight and increase primary weight.
   *   - After all steps, call `routeToPrimary()` to ensure clean handoff.
   *   - Set mode to `draining` during the process.
   *
   * @param serviceName - Service to drain.
   * @param stepMs      - Wait time between steps in milliseconds.
   * @param steps       - Number of transition steps.
   */
  public async drainTowardsPrimary(
    serviceName: string,
    stepMs: number,
    steps: number,
  ): Promise<void> {
    // TODO: Implement graduated drain loop
    this.modes.set(serviceName, 'draining');
    this.logger.debug(
      `[STUB] drainTowardsPrimary called for "${serviceName}" ` +
        `(steps=${steps}, stepMs=${stepMs}ms)`,
    );
    return Promise.resolve();
  }

  /**
   * Returns the current traffic distribution mode for a service.
   *
   * @param serviceName - Service to query.
   * @returns Current `TrafficMode`. Defaults to `primary-only` if not set.
   */
  public getCurrentMode(serviceName: string): TrafficMode {
    return this.modes.get(serviceName) ?? 'primary-only';
  }
}
