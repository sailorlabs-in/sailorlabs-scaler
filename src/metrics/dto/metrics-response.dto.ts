import { ApiProperty } from '@nestjs/swagger';

/**
 * DTOs for the metrics endpoint response.
 *
 * Using explicit DTOs (rather than raw `systeminformation` types) means:
 *   - The API surface is stable even if we change the underlying collector.
 *   - We can document every field with JSDoc for future developers.
 *   - We control exactly what goes over the wire (no accidental data leaks).
 */

/**
 * CPU usage breakdown at the time of measurement.
 */
export class CpuMetricsDto {
  @ApiProperty({
    description: 'Total CPU load across all cores, as a percentage (0–100)',
    example: 12.41,
  })
  currentLoad!: number;

  @ApiProperty({
    description: 'User-space CPU load, as a percentage',
    example: 5.72,
  })
  currentLoadUser!: number;

  @ApiProperty({
    description: 'Kernel-space CPU load, as a percentage',
    example: 6.58,
  })
  currentLoadSystem!: number;
}

/**
 * Memory usage at the time of measurement.
 */
export class MemoryMetricsDto {
  @ApiProperty({ description: 'Total installed RAM in bytes', example: 34182459392 })
  total!: number;

  @ApiProperty({ description: 'Free RAM in bytes (not including OS cache)', example: 17070317568 })
  free!: number;

  @ApiProperty({ description: 'Used RAM in bytes', example: 17112141824 })
  used!: number;

  @ApiProperty({ description: 'Used RAM as a percentage of total (0–100)', example: 50.06 })
  usedPercent!: number;
}

/**
 * System load average and current overall load.
 */
export class LoadMetricsDto {
  @ApiProperty({
    description:
      '1-minute load average reported by the OS. On single-core systems a value > 1.0 means the CPU is overloaded.',
    example: 0.45,
  })
  avgLoad!: number;

  @ApiProperty({
    description: 'Instantaneous overall CPU load as a percentage',
    example: 12.41,
  })
  currentLoad!: number;
}

/**
 * Per-interface network throughput.
 */
export class NetworkInterfaceMetricsDto {
  @ApiProperty({ description: 'Interface name (e.g. "eth0", "wlan0")', example: 'eth0' })
  iface!: string;

  @ApiProperty({ description: 'Bytes received per second', example: 1024 })
  rxSec!: number;

  @ApiProperty({ description: 'Bytes transmitted per second', example: 512 })
  txSec!: number;
}

/**
 * Top-level metrics response returned by `GET /metrics`.
 */
export class MetricsResponseDto {
  @ApiProperty({ type: CpuMetricsDto, description: 'CPU usage metrics' })
  cpu!: CpuMetricsDto;

  @ApiProperty({ type: MemoryMetricsDto, description: 'Memory usage metrics' })
  memory!: MemoryMetricsDto;

  @ApiProperty({ type: LoadMetricsDto, description: 'System load metrics' })
  load!: LoadMetricsDto;

  @ApiProperty({ description: 'System uptime in seconds', example: 180194 })
  uptime!: number;

  @ApiProperty({
    type: [NetworkInterfaceMetricsDto],
    description: 'Per-interface network throughput metrics',
  })
  network!: NetworkInterfaceMetricsDto[];

  @ApiProperty({
    description: 'ISO-8601 timestamp of when this sample was collected',
    example: '2026-07-09T04:46:36.535Z',
  })
  collectedAt!: string;
}
