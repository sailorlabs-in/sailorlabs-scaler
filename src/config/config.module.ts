import { Module } from '@nestjs/common';
import { ConfigService } from './config.service';
import { LoggerService } from '../common/logger/logger.service';

/**
 * ConfigModule owns configuration loading and validation.
 *
 * It is marked `global: true` so every other module in the application
 * can inject `ConfigService` without re-importing this module.
 *
 * The module is intentionally kept simple — no external libraries
 * (e.g. @nestjs/config) are introduced so the YAML parsing logic
 * remains fully under our control.
 */
@Module({
  providers: [ConfigService, LoggerService],
  exports: [ConfigService],
})
export class ConfigModule {}
