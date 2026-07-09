import { Injectable } from '@nestjs/common';
import { LoggerService } from '../common/logger/logger.service';
import { ConfigService } from '../config/config.service';
import { MetricsService } from '../metrics/metrics.service';
import { TrafficService } from '../traffic/traffic.service';
import { WakeOnLanService } from '../wol/wol.service';
import { HealthCheckerService } from '../health/health-checker.service';
import { NodeManager } from '../nodes/node-manager.service';
import { DockerService } from '../docker/docker.service';
import {
  IScalerService,
  IScalingContext,
  IScalingEvaluationResult,
} from './interfaces/scaler.interface';

/**
 * ScalerService is the orchestration core of SailorScaler.
 *
 * Why this exists:
 *   - No single service has enough context to make scaling decisions alone:
 *     metrics come from MetricsService, node state from NodeManager, WoL
 *     from WakeOnLanService, traffic from TrafficService, and container
 *     management from DockerService.
 *   - ScalerService is the single place where ALL of these are combined
 *     into a coherent scale-up / scale-down flow.
 *   - Keeping orchestration here means each subordinate service remains
 *     focused on its own single responsibility.
 *
 * Phase 2 Status: STUB – method signatures and TODO comments only.
 */
@Injectable()
export class ScalerService implements IScalerService {
  constructor(
    private readonly configService: ConfigService,
    private readonly metricsService: MetricsService,
    private readonly trafficService: TrafficService,
    private readonly wolService: WakeOnLanService,
    private readonly healthChecker: HealthCheckerService,
    private readonly nodeManager: NodeManager,
    private readonly dockerService: DockerService,
    private readonly logger: LoggerService,
  ) {
    this.logger.setContext(ScalerService.name);
  }

  /**
   * Evaluates whether a scaling action is warranted based on the current
   * metrics snapshot and consecutive sample counters.
   *
   * TODO (Phase 3):
   *   - Read `cpuScaleUpThresholdPercent` and `cpuScaleDownThresholdPercent`
   *     from ConfigService.
   *   - Compare `context.metrics.cpu.currentLoad` against thresholds.
   *   - Check `context.consecutiveHighSamples` vs `scaleUpSamples` in config.
   *   - Check `context.consecutiveLowSamples` vs `scaleDownSamples` in config.
   *   - Check NodeManager to avoid issuing a scale-up if already scaled out.
   *   - Check whether the service is marked `scalable: true` in config.
   *
   * @param context - Current metrics and counters.
   * @returns Scaling decision and reason.
   */
  public evaluate(context: IScalingContext): IScalingEvaluationResult {
    // TODO: Implement threshold-based evaluation logic
    this.logger.debug(
      `[STUB] evaluate called for service "${context.serviceName}". ` +
        `CPU: ${context.metrics.cpu.currentLoad}%`,
    );
    return { decision: 'no-action', reason: 'Stub: evaluation not implemented' };
  }

  /**
   * Executes the full scale-up sequence for the given service.
   *
   * TODO (Phase 3) — Ordered steps:
   *   1. Validate the service is `scalable: true` in config.
   *   2. Identify the secondary (wakeable) node from NodeManager.
   *   3. Get the node's MAC and broadcast address from ConfigService.
   *   4. Call `wolService.wake({ mac, broadcastAddress })`.
   *   5. Call `nodeManager.setNodeStatus(nodeId, 'waking')`.
   *   6. Call `healthChecker.waitUntilHealthy(address, timeoutSeconds)`.
   *   7. If not healthy within timeout, abort and log error.
   *   8. Call `dockerService.startService(...)` for the service on the desktop.
   *   9. Call `trafficService.routeToSecondary(serviceName, 1, 9)`.
   *  10. Call `nodeManager.setNodeStatus(nodeId, 'online')`.
   *  11. Log the completed scale-up for audit purposes.
   *
   * @param serviceName - Name of the service to scale out.
   */
  public async scaleUp(serviceName: string): Promise<void> {
    // TODO: Implement full scale-up orchestration flow
    this.logger.debug(`[STUB] scaleUp called for service "${serviceName}"`);
    return Promise.resolve();
  }

  /**
   * Executes the full scale-down sequence for the given service.
   *
   * TODO (Phase 3) — Ordered steps:
   *   1. Identify the secondary node that is currently `online` in NodeManager.
   *   2. Call `trafficService.drainTowardsPrimary(serviceName, stepMs, steps)`.
   *   3. Call `nodeManager.setNodeStatus(nodeId, 'draining')`.
   *   4. Wait for the drain to complete (TrafficService will await it).
   *   5. Call `dockerService.stopService(daemonAddress, containerId)`.
   *   6. Send an OS shutdown command to the desktop (SSH or ACPI — future).
   *   7. Call `nodeManager.setNodeStatus(nodeId, 'offline')`.
   *   8. Log the completed scale-down for audit purposes.
   *
   * @param serviceName - Name of the service to scale down.
   */
  public async scaleDown(serviceName: string): Promise<void> {
    // TODO: Implement full scale-down orchestration flow
    this.logger.debug(`[STUB] scaleDown called for service "${serviceName}"`);
    return Promise.resolve();
  }
}
