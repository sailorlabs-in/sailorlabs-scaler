import { Module } from '@nestjs/common';
import { TrafficService } from './traffic.service';
import { NginxModule } from '../nginx/nginx.module';
import { ConfigModule } from '../config/config.module';
import { LoggerService } from '../common/logger/logger.service';

/**
 * TrafficModule owns traffic distribution logic.
 *
 * Dependencies:
 *   - NginxModule  — provides NginxService to write upstream configs + reload nginx
 *   - ConfigModule — provides ConfigService to look up node endpoints and weights
 *
 * Previously this module imported ProxyModule (http-proxy). It now imports
 * NginxModule instead, because nginx handles the actual reverse proxying
 * and SailorScaler controls it by writing upstream config files.
 *
 * Exported so ScalerModule can inject TrafficService into the
 * orchestration flow without re-importing this module.
 */
@Module({
  imports: [NginxModule, ConfigModule],
  providers: [TrafficService, LoggerService],
  exports: [TrafficService],
})
export class TrafficModule {}
