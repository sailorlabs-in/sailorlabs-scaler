import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module';
import { MetricsModule } from './metrics/metrics.module';
import { SchedulerModule } from './scheduler/scheduler.module';
import { HealthModule } from './health/health.module';
import { NodesModule } from './nodes/nodes.module';
import { DockerModule } from './docker/docker.module';
import { ProxyModule } from './proxy/proxy.module';
import { NginxModule } from './nginx/nginx.module';
import { TrafficModule } from './traffic/traffic.module';
import { WolModule } from './wol/wol.module';
import { ScalerModule } from './scaler/scaler.module';

/**
 * AppModule is the root NestJS module that composes all feature modules.
 *
 * Module loading order:
 *   1. ConfigModule    — must initialise first; all other modules depend on it.
 *   2. MetricsModule   — standalone, only depends on systeminformation.
 *   3. SchedulerModule — depends on MetricsModule + ConfigModule.
 *   4. HealthModule    — standalone for Phase 1, expands in Phase 3.
 *   5. NodesModule     — depends on ConfigModule.
 *   6. DockerModule    — standalone wrapper around Dockerode.
 *   7. ProxyModule     — stub only; nginx handles actual proxying.
 *   8. NginxModule     — writes upstream config files + calls nginx -s reload.
 *   9. TrafficModule   — depends on NginxModule + ConfigModule.
 *  10. WolModule       — standalone wake_on_lan wrapper.
 *  11. ScalerModule    — orchestrates all of the above.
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
    NginxModule,
    TrafficModule,
    WolModule,
    ScalerModule,
  ],
})
export class AppModule {}
