import { Module } from '@nestjs/common';
import { ProxyService } from './proxy.service';
import { LoggerService } from '../common/logger/logger.service';

/**
 * ProxyModule owns the HTTP reverse proxy server.
 *
 * Exported so TrafficModule (which controls routing config) and
 * ScalerModule (which orchestrates the migration) can inject ProxyService.
 */
@Module({
  providers: [ProxyService, LoggerService],
  exports: [ProxyService],
})
export class ProxyModule {}
