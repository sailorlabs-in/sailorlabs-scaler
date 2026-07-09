import { Injectable } from '@nestjs/common';
import { LoggerService } from '../common/logger/logger.service';
import {
  IProxyService,
  IServiceRoutingConfig,
} from './interfaces/proxy.interface';

/**
 * ProxyService manages the HTTP reverse proxy that routes incoming requests
 * to the appropriate backend node.
 *
 * Why this exists:
 *   - The Pi's service (e.g. `relayflow`) is always reachable via this proxy.
 *   - When traffic is shifted to the desktop, only the routing table changes —
 *     callers continue hitting the same proxy port, unaware of the migration.
 *   - All `http-proxy` / `http.createServer` logic is isolated here so that
 *     changing the proxy library is a single-file change.
 *
 * Phase 2 Status: STUB – method signatures and TODO comments only.
 */
@Injectable()
export class ProxyService implements IProxyService {
  /**
   * Tracks current routing configuration per service.
   * Updated by TrafficService when weights change.
   */
  private readonly routingConfigs: Map<string, IServiceRoutingConfig> =
    new Map();

  constructor(private readonly logger: LoggerService) {
    this.logger.setContext(ProxyService.name);
  }

  /**
   * Starts the HTTP proxy server on the given port.
   *
   * TODO (Phase 3):
   *   - Create an `http.Server` using Node's built-in `http` module.
   *   - On each request, call `selectTarget()` to pick a backend.
   *   - Use `httpProxy.createProxyServer()` to forward and return the response.
   *   - Handle proxy errors (connection refused, timeout) and return 502/504.
   *   - Read listening port from config or as a parameter.
   *
   * @param port - TCP port for the proxy to listen on.
   */
  public async start(port: number): Promise<void> {
    // TODO: Implement proxy server startup
    this.logger.debug(`[STUB] Proxy server start called on port ${port}`);
    return Promise.resolve();
  }

  /**
   * Gracefully stops the HTTP proxy server.
   *
   * TODO (Phase 3):
   *   - Call `server.close()` and wait for in-flight connections to drain.
   *   - Set a drain timeout to force-close after N seconds.
   */
  public async stop(): Promise<void> {
    // TODO: Implement proxy server shutdown
    this.logger.debug('[STUB] Proxy server stop called');
    return Promise.resolve();
  }

  /**
   * Replaces the routing configuration for the given service.
   *
   * Called by TrafficService when the target weights change (e.g. after
   * the desktop PC comes online and traffic must be shifted its way).
   *
   * TODO (Phase 3):
   *   - Validate that every target in `config.targets` is reachable.
   *   - Apply the new config atomically (replace entire entry in the map).
   *   - Log the old vs new target distribution for audit purposes.
   *
   * @param config - New routing configuration to apply immediately.
   */
  public updateRoutingConfig(config: IServiceRoutingConfig): void {
    // TODO: Validate and apply routing config
    this.routingConfigs.set(config.serviceName, config);
    this.logger.debug(
      `[STUB] Routing config updated for service "${config.serviceName}". ` +
        `Targets: ${config.targets.map((t) => `${t.nodeId}(w=${t.weight})`).join(', ')}`,
    );
  }

  /**
   * Returns the current routing configurations for all services.
   *
   * @returns A Map from serviceName → `IServiceRoutingConfig`.
   */
  public getCurrentRoutingConfigs(): Map<string, IServiceRoutingConfig> {
    return this.routingConfigs;
  }

  /**
   * Selects a backend target for an incoming request using weighted
   * round-robin selection.
   *
   * TODO (Phase 3):
   *   - Implement proper weighted round-robin (WRR) algorithm.
   *   - Track per-target request counts in memory.
   *   - Skip targets that are currently marked unhealthy by HealthChecker.
   *   - Fall back to an always-on node if all weighted targets are unavailable.
   *
   * @param serviceName - Name of the service the request is for.
   * @returns The selected `IProxyTarget`, or `undefined` if none available.
   */
  private selectTarget(
    serviceName: string,
  ): import('./interfaces/proxy.interface').IProxyTarget | undefined {
    // TODO: Implement weighted round-robin selection
    const config = this.routingConfigs.get(serviceName);
    if (!config || config.targets.length === 0) {
      this.logger.warn(`No routing targets found for service "${serviceName}"`);
      return undefined;
    }
    // Placeholder: always return the first target
    return config.targets[0];
  }
}
