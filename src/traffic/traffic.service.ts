import { Injectable, OnModuleInit } from '@nestjs/common';
import { LoggerService } from '../common/logger/logger.service';
import { ConfigService } from '../config/config.service';
import { NginxService } from '../nginx/nginx.service';
import { IProxyTarget } from '../proxy/interfaces/proxy.interface';
import { ITrafficService, TrafficMode } from './interfaces/traffic.interface';

/** Default weight given to the primary node when it is the sole backend */
const PRIMARY_ONLY_WEIGHT = 1;

/**
 * TrafficService controls how HTTP traffic is distributed across nodes.
 *
 * Why this exists:
 *   - Separates "what the current traffic split is" (TrafficService) from
 *     "how to apply it to nginx" (NginxService) and "when to change it"
 *     (ScalerService).
 *   - ScalerService calls high-level methods like `routeToPrimary()` or
 *     `routeToSecondary()` without knowing anything about nginx config files.
 *   - All weight calculations and target list building happen here.
 *
 * Flow:
 *   ScalerService.scaleUp()
 *     → TrafficService.routeToSecondary('relayflow', 1, 9)
 *       → builds IProxyTarget[] with weights
 *       → NginxService.applyUpstream('relayflow', targets)
 *         → writes /etc/nginx/conf.d/sailor-relayflow.conf
 *         → runs `sudo nginx -s reload`
 */
@Injectable()
export class TrafficService implements ITrafficService, OnModuleInit {
  /**
   * Tracks the current routing mode per service.
   * Initialised to `primary-only` on startup.
   */
  private readonly modes: Map<string, TrafficMode> = new Map();

  constructor(
    private readonly nginxService: NginxService,
    private readonly configService: ConfigService,
    private readonly logger: LoggerService,
  ) {
    this.logger.setContext(TrafficService.name);
  }

  /**
   * On startup, initialises all scalable services to `primary-only` mode
   * in the in-memory state map (does NOT write nginx files — nginx's
   * existing config is trusted at startup).
   */
  public onModuleInit(): void {
    const services = this.configService.getAllServices();
    for (const serviceName of Object.keys(services)) {
      this.modes.set(serviceName, 'primary-only');
    }
    this.logger.log(
      `TrafficService initialised. Services: [${Object.keys(services).join(', ')}]`,
    );
  }

  /**
   * Routes all traffic for a service to the primary (always-on) node.
   *
   * Builds a target list with only the primary node at weight=1 and applies
   * it to nginx. Called on startup (after a crash recovery) and after
   * scale-down completes.
   *
   * @param serviceName - Service to configure.
   */
  public async routeToPrimary(serviceName: string): Promise<void> {
    this.logger.log(`Routing "${serviceName}" → PRIMARY only`);

    const primaryNodeId = this.configService
      .getAllNodes();

    // Find the always-on node ID
    const alwaysOnNodeId = Object.entries(primaryNodeId).find(
      ([, cfg]) => cfg.alwaysOn,
    )?.[0];

    if (!alwaysOnNodeId) {
      this.logger.warn(`No alwaysOn node found. Skipping nginx update for "${serviceName}".`);
      this.modes.set(serviceName, 'primary-only');
      return;
    }

    const serviceConfig = this.configService.getServiceConfig(serviceName);
    const primaryEndpoint = serviceConfig.nodes[alwaysOnNodeId];

    if (!primaryEndpoint) {
      this.logger.warn(
        `Service "${serviceName}" has no endpoint for primary node "${alwaysOnNodeId}". ` +
          `Skipping nginx update.`,
      );
      this.modes.set(serviceName, 'primary-only');
      return;
    }

    const targets: IProxyTarget[] = [
      {
        nodeId: alwaysOnNodeId,
        host: primaryEndpoint.host,
        port: primaryEndpoint.port,
        weight: PRIMARY_ONLY_WEIGHT,
      },
    ];

    await this.nginxService.applyUpstream(serviceName, targets);
    this.modes.set(serviceName, 'primary-only');

    this.logger.log(
      `"${serviceName}" now routing to primary (${alwaysOnNodeId}: ` +
        `${primaryEndpoint.host}:${primaryEndpoint.port})`,
    );
  }

  /**
   * Shifts the majority of traffic for a service to the secondary (desktop)
   * node while keeping the primary as an overflow backend.
   *
   * Writes a weighted nginx upstream file and reloads nginx so the change
   * takes effect without dropping in-flight requests.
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
    this.logger.log(
      `Routing "${serviceName}" → SECONDARY (primary w=${primaryWeight}, secondary w=${secondaryWeight})`,
    );

    const serviceConfig = this.configService.getServiceConfig(serviceName);
    const allNodes = this.configService.getAllNodes();

    const targets: IProxyTarget[] = [];

    for (const [nodeId, endpoint] of Object.entries(serviceConfig.nodes)) {
      const nodeConfig = allNodes[nodeId];
      if (!nodeConfig) continue;

      const weight = nodeConfig.alwaysOn ? primaryWeight : secondaryWeight;

      targets.push({
        nodeId,
        host: endpoint.host,
        port: endpoint.port,
        weight,
      });
    }

    await this.nginxService.applyUpstream(serviceName, targets);
    this.modes.set(serviceName, 'scaled-out');

    this.logger.log(
      `"${serviceName}" scaled out. Targets: ` +
        targets.map((t) => `${t.nodeId}(${t.host}:${t.port} w=${t.weight})`).join(', '),
    );
  }

  /**
   * Gradually drains traffic from the secondary back to the primary by
   * stepping through intermediate weight ratios.
   *
   * Each step writes a new nginx upstream config and triggers a graceful
   * reload. After all steps complete, `routeToPrimary()` is called to
   * ensure a clean final handoff.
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
    this.logger.log(
      `Beginning drain of "${serviceName}" toward primary (${steps} steps, ${stepMs}ms each)`,
    );
    this.modes.set(serviceName, 'draining');

    const serviceConfig = this.configService.getServiceConfig(serviceName);
    const allNodes = this.configService.getAllNodes();

    /**
     * Drain algorithm:
     *   Step 0 (current): primary=1, secondary=9
     *   Step 1:           primary=3, secondary=7
     *   Step 2:           primary=5, secondary=5
     *   Step 3:           primary=7, secondary=3
     *   Step 4:           primary=9, secondary=1
     *   Final:            primary only (secondary removed)
     *
     * Weights are linearly interpolated from (1, 9) → (9, 1) across `steps`.
     */
    for (let step = 1; step <= steps; step++) {
      const progress = step / steps; // 0.0 → 1.0
      const secondaryWeight = Math.max(1, Math.round(9 * (1 - progress)));
      const primaryWeight = Math.max(1, Math.round(9 * progress));

      const targets: IProxyTarget[] = [];
      for (const [nodeId, endpoint] of Object.entries(serviceConfig.nodes)) {
        const nodeConfig = allNodes[nodeId];
        if (!nodeConfig) continue;

        targets.push({
          nodeId,
          host: endpoint.host,
          port: endpoint.port,
          weight: nodeConfig.alwaysOn ? primaryWeight : secondaryWeight,
        });
      }

      this.logger.debug(
        `Drain step ${step}/${steps}: ` +
          targets.map((t) => `${t.nodeId} w=${t.weight}`).join(', '),
      );

      await this.nginxService.applyUpstream(serviceName, targets);

      if (step < steps) {
        await this.sleep(stepMs);
      }
    }

    // Final step: move fully to primary
    await this.routeToPrimary(serviceName);
    this.logger.log(`Drain complete for "${serviceName}". All traffic on primary.`);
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

  /**
   * Promisified setTimeout helper to pause between drain steps.
   *
   * @param ms - Milliseconds to sleep.
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
