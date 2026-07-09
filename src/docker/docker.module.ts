import { Module } from '@nestjs/common';
import { DockerService } from './docker.service';
import { LoggerService } from '../common/logger/logger.service';

/**
 * DockerModule provides `DockerService` for container management.
 *
 * Exported so ScalerModule and other future modules can inject
 * DockerService without importing the full module.
 */
@Module({
  providers: [DockerService, LoggerService],
  exports: [DockerService],
})
export class DockerModule {}
