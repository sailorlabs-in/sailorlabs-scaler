import { Injectable } from '@nestjs/common';
import * as si from 'systeminformation';
import { LoggerService } from '../common/logger/logger.service';
import {
  MetricsResponseDto,
  CpuMetricsDto,
  MemoryMetricsDto,
  LoadMetricsDto,
  NetworkInterfaceMetricsDto,
} from './dto/metrics-response.dto';

/**
 * MetricsService is responsible for collecting live system metrics.
 *
 * Why this exists:
 *   - Isolates all `systeminformation` calls in a single place.
 *   - The SchedulerService calls `collect()` on a fixed interval; the result
 *     is cached so `GET /metrics` can respond instantly without blocking.
 *   - Future phases (ScalerService) will read the latest snapshot to decide
 *     whether scaling is needed without triggering additional I/O.
 */
@Injectable()
export class MetricsService {
  /** Latest metrics snapshot – undefined until the first collection. */
  private latestMetrics: MetricsResponseDto | undefined;

  constructor(private readonly logger: LoggerService) {
    this.logger.setContext(MetricsService.name);
  }

  /**
   * Collects a new metrics snapshot using `systeminformation`.
   *
   * All four data sources (CPU load, memory, load average, network) are
   * fetched in parallel to minimise wall-clock time of each collection cycle.
   *
   * @returns The freshly collected `MetricsResponseDto`.
   */
  public async collect(): Promise<MetricsResponseDto> {
    try {
      const [cpuLoad, memory, load, networkStats] = await Promise.all([
        si.currentLoad(),
        si.mem(),
        si.currentLoad(), // systeminformation exposes load avg via currentLoad().avgLoad
        si.networkStats(),
      ]);

      const cpu: CpuMetricsDto = {
        currentLoad: this.round(cpuLoad.currentLoad),
        currentLoadUser: this.round(cpuLoad.currentLoadUser),
        currentLoadSystem: this.round(cpuLoad.currentLoadSystem),
      };

      const usedPercent =
        memory.total > 0
          ? this.round((memory.used / memory.total) * 100)
          : 0;

      const memoryMetrics: MemoryMetricsDto = {
        total: memory.total,
        free: memory.free,
        used: memory.used,
        usedPercent,
      };

      const loadMetrics: LoadMetricsDto = {
        avgLoad: this.round(load.avgLoad ?? 0),
        currentLoad: this.round(load.currentLoad),
      };

      const network: NetworkInterfaceMetricsDto[] = (networkStats ?? []).map(
        (iface): NetworkInterfaceMetricsDto => ({
          iface: iface.iface,
          rxSec: this.round(iface.rx_sec ?? 0),
          txSec: this.round(iface.tx_sec ?? 0),
        }),
      );

      const snapshot: MetricsResponseDto = {
        cpu,
        memory: memoryMetrics,
        load: loadMetrics,
        uptime: si.time().uptime,
        network,
        collectedAt: new Date().toISOString(),
      };

      this.latestMetrics = snapshot;
      this.logger.verbose(
        `Metrics collected. CPU: ${cpu.currentLoad}% | RAM: ${memoryMetrics.usedPercent}%`,
      );

      return snapshot;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to collect metrics: ${message}`);
      throw error;
    }
  }

  /**
   * Returns the most recently collected metrics snapshot.
   *
   * Returns `undefined` if no collection has completed yet (i.e. the app
   * just started and the first scheduler tick hasn't run).
   *
   * @returns Latest `MetricsResponseDto` or `undefined`.
   */
  public getLatest(): MetricsResponseDto | undefined {
    return this.latestMetrics;
  }

  /**
   * Rounds a floating-point metric value to 2 decimal places.
   *
   * Systeminformation can return very long decimal sequences; rounding
   * keeps log output and API responses readable without losing meaningful
   * precision.
   *
   * @param value - Raw floating-point value.
   * @returns Value rounded to 2 decimal places.
   */
  private round(value: number): number {
    return Math.round(value * 100) / 100;
  }
}
