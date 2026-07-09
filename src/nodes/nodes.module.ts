import { Module } from '@nestjs/common';
import { NodeManager } from './node-manager.service';
import { ConfigModule } from '../config/config.module';
import { LoggerService } from '../common/logger/logger.service';

/**
 * NodesModule owns the central node state registry.
 *
 * Depends on ConfigModule to initialise node states from config.yaml.
 * Exported so ScalerModule, HealthModule, and TrafficModule can inject
 * NodeManager without circular dependency issues.
 */
@Module({
  imports: [ConfigModule],
  providers: [NodeManager, LoggerService],
  exports: [NodeManager],
})
export class NodesModule {}
