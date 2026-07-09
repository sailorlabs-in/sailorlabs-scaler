import { Module } from '@nestjs/common';
import { TrafficService } from './traffic.service';
import { ProxyModule } from '../proxy/proxy.module';
import { ConfigModule } from '../config/config.module';
import { LoggerService } from '../common/logger/logger.service';

/**
 * TrafficModule owns traffic distribution logic.
 *
 * Depends on ProxyModule (to update proxy routing) and ConfigModule
 * (to look up node endpoints). Exported for ScalerModule to inject.
 */
@Module({
  imports: [ProxyModule, ConfigModule],
  providers: [TrafficService, LoggerService],
  exports: [TrafficService],
})
export class TrafficModule {}
