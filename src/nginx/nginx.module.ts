import { Module } from '@nestjs/common';
import { NginxService } from './nginx.service';
import { ConfigModule } from '../config/config.module';
import { LoggerService } from '../common/logger/logger.service';

/**
 * NginxModule owns all nginx upstream configuration management.
 *
 * It provides `NginxService` which:
 *   - Writes nginx `upstream {}` config files to disk.
 *   - Reloads nginx after each config change via `nginx -s reload`.
 *
 * Exported so TrafficModule (which decides *how* to weight traffic)
 * and ScalerModule (which orchestrates the full scale-up/down flow)
 * can inject NginxService directly.
 *
 * Depends on ConfigModule to read `nginx.configDir`, `nginx.reloadCommand`,
 * and `nginx.filePrefix` at startup.
 */
@Module({
  imports: [ConfigModule],
  providers: [NginxService, LoggerService],
  exports: [NginxService],
})
export class NginxModule {}
