import { MetricsResponseDto } from '../../metrics/dto/metrics-response.dto';

/**
 * Represents a scaling decision made by ScalerService.
 */
export type ScalingDecision = 'scale-up' | 'scale-down' | 'no-action';

/**
 * Context passed to the scaler when evaluating whether to act.
 */
export interface IScalingContext {
  /** Latest metrics snapshot from MetricsService */
  metrics: MetricsResponseDto;

  /** Name of the service under evaluation */
  serviceName: string;

  /** Number of consecutive samples above the scale-up threshold */
  consecutiveHighSamples: number;

  /** Number of consecutive samples below the scale-down threshold */
  consecutiveLowSamples: number;
}

/**
 * Result of a scaling evaluation.
 */
export interface IScalingEvaluationResult {
  /** What action (if any) the scaler decided to take */
  decision: ScalingDecision;

  /** Human-readable reason for the decision */
  reason: string;
}

/**
 * Contract for the ScalerService — the orchestration core of SailorScaler.
 *
 * ScalerService coordinates the full scale-up and scale-down lifecycle:
 *
 *   Scale-up flow:
 *     1. Detect high load (via evaluate())
 *     2. Call WakeOnLanService.wake() for the desktop
 *     3. Wait for HealthCheckerService.waitUntilHealthy()
 *     4. Call DockerService.startService() on the desktop
 *     5. Call TrafficService.routeToSecondary()
 *     6. Update NodeManager status
 *
 *   Scale-down flow:
 *     1. Detect sustained low load (via evaluate())
 *     2. Call TrafficService.drainTowardsPrimary()
 *     3. Call DockerService.stopService() on the desktop
 *     4. Shutdown the desktop (future: via SSH or Docker swarm)
 *     5. Update NodeManager status
 */
export interface IScalerService {
  /**
   * Evaluates whether a scaling action is needed based on current metrics.
   *
   * @param context - Current metrics and sample counters.
   * @returns Evaluation result with decision and reason.
   */
  evaluate(context: IScalingContext): IScalingEvaluationResult;

  /**
   * Executes the full scale-up flow for a service.
   *
   * @param serviceName - Name of the service to scale up.
   */
  scaleUp(serviceName: string): Promise<void>;

  /**
   * Executes the full scale-down flow for a service.
   *
   * @param serviceName - Name of the service to scale down.
   */
  scaleDown(serviceName: string): Promise<void>;
}
