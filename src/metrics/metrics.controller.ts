import { Controller, Get, NotFoundException } from '@nestjs/common';
import {
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiNotFoundResponse,
} from '@nestjs/swagger';
import { MetricsService } from './metrics.service';
import { MetricsResponseDto } from './dto/metrics-response.dto';

/**
 * MetricsController exposes the collected system metrics over HTTP.
 *
 * No business logic lives here — it delegates entirely to MetricsService.
 * If no metrics have been collected yet (app just started), it returns 404
 * so callers know the data isn't ready rather than receiving empty/null data.
 */
@ApiTags('Metrics')
@Controller('metrics')
export class MetricsController {
  constructor(private readonly metricsService: MetricsService) {}

  /**
   * Returns the latest collected system metrics snapshot.
   *
   * @returns `MetricsResponseDto` containing CPU, RAM, load, uptime, network.
   * @throws `NotFoundException` (404) if no metrics have been collected yet.
   */
  @Get()
  @ApiOperation({
    summary: 'Get latest system metrics',
    description:
      'Returns the most recently collected snapshot of CPU load, memory usage, ' +
      'system load average, uptime, and per-interface network throughput. ' +
      'Metrics are refreshed every second by the scheduler. ' +
      'Returns 404 if the first collection cycle has not yet completed (app just started).',
  })
  @ApiResponse({
    status: 200,
    description: 'Latest metrics snapshot',
    type: MetricsResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Metrics not yet available — first collection cycle has not completed.',
  })
  public getMetrics(): MetricsResponseDto {
    const latest = this.metricsService.getLatest();

    if (!latest) {
      throw new NotFoundException(
        'Metrics not yet available. The first collection cycle has not completed.',
      );
    }

    return latest;
  }
}
