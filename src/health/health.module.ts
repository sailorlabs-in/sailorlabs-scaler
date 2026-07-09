import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { HealthCheckerService } from './health-checker.service';
import { LoggerService } from '../common/logger/logger.service';

/**
 * HealthModule provides the liveness endpoint and the remote node health
 * checking service used by ScalerModule in future phases.
 *
 * HealthCheckerService is exported so ScalerModule can inject it directly
 * when orchestrating scale-up/down flows.
 */
@Module({
  controllers: [HealthController],
  providers: [HealthCheckerService, LoggerService],
  exports: [HealthCheckerService],
})
export class HealthModule {}
