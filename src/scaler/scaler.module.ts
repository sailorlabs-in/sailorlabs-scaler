import { Module } from '@nestjs/common';
import { ScalerService } from './scaler.service';
import { ConfigModule } from '../config/config.module';
import { MetricsModule } from '../metrics/metrics.module';
import { TrafficModule } from '../traffic/traffic.module';
import { WolModule } from '../wol/wol.module';
import { HealthModule } from '../health/health.module';
import { NodesModule } from '../nodes/nodes.module';
import { DockerModule } from '../docker/docker.module';
import { LoggerService } from '../common/logger/logger.service';

/**
 * ScalerModule wires the orchestration core.
 *
 * It imports every subordinate module that ScalerService depends on:
 *   - ConfigModule    — thresholds and node/service definitions
 *   - MetricsModule   — live CPU/RAM snapshots
 *   - TrafficModule   — routing control
 *   - WolModule       — Wake-on-LAN
 *   - HealthModule    — remote node probing
 *   - NodesModule     — node state registry
 *   - DockerModule    — container management
 */
@Module({
  imports: [
    ConfigModule,
    MetricsModule,
    TrafficModule,
    WolModule,
    HealthModule,
    NodesModule,
    DockerModule,
  ],
  providers: [ScalerService, LoggerService],
  exports: [ScalerService],
})
export class ScalerModule {}
