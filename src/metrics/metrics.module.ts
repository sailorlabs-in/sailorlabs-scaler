import { Module } from '@nestjs/common';
import { MetricsService } from './metrics.service';
import { MetricsController } from './metrics.controller';
import { LoggerService } from '../common/logger/logger.service';

/**
 * MetricsModule owns all system metrics collection.
 *
 * It exports `MetricsService` so the SchedulerModule can trigger collection
 * and future modules (e.g. ScalerModule) can read the latest snapshot.
 */
@Module({
  controllers: [MetricsController],
  providers: [MetricsService, LoggerService],
  exports: [MetricsService],
})
export class MetricsModule {}
