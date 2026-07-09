import { Injectable, OnModuleInit } from '@nestjs/common';
import { SchedulerRegistry } from '@nestjs/schedule';
import { MetricsService } from '../metrics/metrics.service';
import { ConfigService } from '../config/config.service';
import { LoggerService } from '../common/logger/logger.service';

/** Name used to register/reference the metrics interval in SchedulerRegistry */
const METRICS_INTERVAL_NAME = 'sailor-scaler:metrics-collection';

/**
 * SchedulerService manages all recurring background jobs.
 *
 * Why this exists:
 *   - Separates the *scheduling* concern from the *business* concern.
 *   - MetricsService only knows how to collect; it doesn't know when.
 *   - Using SchedulerRegistry (rather than @Interval decorator) allows
 *     dynamic interval reconfiguration at runtime without restarting.
 *   - Future phases will add additional jobs (scale-check, health-ping)
 *     through this same service without touching MetricsService.
 *
 * Current jobs:
 *   - metrics-collection: runs every `metricsIntervalMs` (default 1 000 ms)
 */
@Injectable()
export class SchedulerService implements OnModuleInit {
  constructor(
    private readonly metricsService: MetricsService,
    private readonly configService: ConfigService,
    private readonly schedulerRegistry: SchedulerRegistry,
    private readonly logger: LoggerService,
  ) {
    this.logger.setContext(SchedulerService.name);
  }

  /**
   * Called by NestJS after all providers have been constructed.
   * Registers the metrics collection interval using the configured interval.
   */
  public onModuleInit(): void {
    const intervalMs = this.configService.getMetricsIntervalMs();
    this.registerMetricsInterval(intervalMs);
    this.logger.log(
      `Scheduler initialised. Metrics collection interval: ${intervalMs}ms`,
    );
  }

  /**
   * Registers the metrics collection interval with NestJS SchedulerRegistry.
   *
   * Using `setInterval` through the registry (rather than a decorator) lets
   * us read the interval duration from config and clear/recreate it at
   * runtime if the config is hot-reloaded in a future phase.
   *
   * @param intervalMs - Collection frequency in milliseconds.
   */
  private registerMetricsInterval(intervalMs: number): void {
    const interval = setInterval(() => {
      void this.runMetricsCollection();
    }, intervalMs);

    this.schedulerRegistry.addInterval(METRICS_INTERVAL_NAME, interval);
    this.logger.debug(
      `Registered interval "${METRICS_INTERVAL_NAME}" at ${intervalMs}ms`,
    );
  }

  /**
   * Executes a single metrics collection cycle.
   *
   * Errors are caught and logged here (not re-thrown) so a transient
   * `systeminformation` failure doesn't crash the entire interval loop.
   */
  private async runMetricsCollection(): Promise<void> {
    try {
      await this.metricsService.collect();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Metrics collection cycle failed: ${message}`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  /**
   * Returns whether the metrics collection interval is currently active.
   *
   * Useful for diagnostic endpoints in future phases.
   *
   * @returns `true` if the interval has been registered.
   */
  public isMetricsIntervalActive(): boolean {
    try {
      this.schedulerRegistry.getInterval(METRICS_INTERVAL_NAME);
      return true;
    } catch {
      return false;
    }
  }
}
