import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { SchedulerService } from './scheduler.service';
import { MetricsModule } from '../metrics/metrics.module';
import { ConfigModule } from '../config/config.module';
import { LoggerService } from '../common/logger/logger.service';

/**
 * SchedulerModule owns all background job registration.
 *
 * It imports:
 *   - `ScheduleModule.forRoot()` — activates the NestJS task scheduler
 *   - `MetricsModule` — provides MetricsService for the collection job
 *   - `ConfigModule` — provides ConfigService to read the interval duration
 */
@Module({
  imports: [
    ScheduleModule.forRoot(),
    MetricsModule,
    ConfigModule,
  ],
  providers: [SchedulerService, LoggerService],
  exports: [SchedulerService],
})
export class SchedulerModule {}
