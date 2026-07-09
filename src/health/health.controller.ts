import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { HealthResponseDto } from './dto/health-response.dto';

/**
 * HealthController exposes the application liveness endpoint.
 *
 * This endpoint is intentionally simple — it returns 200 OK as long as
 * the application process is alive and the Express server is accepting
 * connections. More detailed readiness logic will be added in Phase 3
 * via HealthCheckerService.
 */
@ApiTags('Health')
@Controller('health')
export class HealthController {
  /**
   * Application liveness probe.
   *
   * @returns `{ status: "healthy" }` when the application is running.
   */
  @Get()
  @ApiOperation({
    summary: 'Application liveness probe',
    description:
      'Returns HTTP 200 with `{ "status": "healthy" }` as long as the NestJS process ' +
      'is alive and accepting connections. This endpoint is suitable for use as a ' +
      'Docker/Kubernetes liveness probe. Future phases will include dependency ' +
      'checks (remote nodes, Docker socket) and may return "degraded" or "unhealthy".',
  })
  @ApiResponse({
    status: 200,
    description: 'Application is healthy and accepting requests',
    type: HealthResponseDto,
  })
  public getHealth(): HealthResponseDto {
    return { status: 'healthy' };
  }
}
