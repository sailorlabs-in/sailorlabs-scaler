import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO for the `GET /health` response.
 *
 * Keeping this as a standalone class makes it easy to extend later —
 * for example, adding `version`, `uptime`, or `dependencies` fields —
 * without changing the controller signature.
 */
export class HealthResponseDto {
  @ApiProperty({
    description:
      'Overall liveness status of the application. Currently always "healthy" if the app is reachable. ' +
      'Future phases will return "degraded" or "unhealthy" based on dependency checks.',
    enum: ['healthy', 'degraded', 'unhealthy'],
    example: 'healthy',
  })
  status!: 'healthy' | 'degraded' | 'unhealthy';
}
