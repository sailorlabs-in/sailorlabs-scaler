import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module';
import { MetricsModule } from './metrics/metrics.module';
import { SchedulerModule } from './scheduler/scheduler.module';
import { HealthModule } from './health/health.module';
import { NodesModule } from './nodes/nodes.module';
import { DockerModule } from './docker/docker.module';
import { ProxyModule } from './proxy/proxy.module';
import { TrafficModule } from './traffic/traffic.module';
import { WolModule } from './wol/wol.module';
import { ScalerModule } from './scaler/scaler.module';

/**
 * AppModule is the root NestJS module that composes all feature modules.
 *
 * Module loading order matters:
 *   1. ConfigModule — must initialise first as all other modules depend on it.
 *   2. MetricsModule — standalone, only depends on systeminformation.
 *   3. SchedulerModule — depends on MetricsModule + ConfigModule.
 *   4. HealthModule — standalone for Phase 1, expands in Phase 3.
 *   5. NodesModule — depends on ConfigModule.
 *   6. DockerModule — standalone wrapper around Dockerode.
 *   7. ProxyModule — standalone http-proxy wrapper.
 *   8. TrafficModule — depends on ProxyModule + ConfigModule.
 *   9. WolModule — standalone wake_on_lan wrapper.
 *  10. ScalerModule — depends on all of the above.
 *
 * NestJS handles circular dependency detection and initialisation ordering
 * automatically via its DI container.
 */
@Module({
  imports: [
    ConfigModule,
    MetricsModule,
    SchedulerModule,
    HealthModule,
    NodesModule,
    DockerModule,
    ProxyModule,
    TrafficModule,
    WolModule,
    ScalerModule,
  ],
})
export class AppModule {}
