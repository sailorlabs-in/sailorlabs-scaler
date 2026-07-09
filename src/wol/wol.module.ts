import { Module } from '@nestjs/common';
import { WakeOnLanService } from './wol.service';
import { LoggerService } from '../common/logger/logger.service';

/**
 * WolModule provides WakeOnLanService for powering on sleeping nodes.
 *
 * Exported so ScalerModule can inject it into the orchestration flow.
 */
@Module({
  providers: [WakeOnLanService, LoggerService],
  exports: [WakeOnLanService],
})
export class WolModule {}
