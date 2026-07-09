import { Injectable, OnModuleInit } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { LoggerService } from '../common/logger/logger.service';
import { ConfigFileNotFoundException } from '../common/exceptions/sailor-scaler.exception';
import { validateSailorScalerConfig } from './config.dto';
import {
  IGlobalConfig,
  INginxConfig,
  INodeConfig,
  ISailorScalerConfig,
  IServiceConfig,
} from './config.interface';

/**
 * The path to the config file, resolved relative to the project root.
 * Override by setting the `SAILOR_SCALER_CONFIG` environment variable.
 */
const DEFAULT_CONFIG_PATH = path.resolve(process.cwd(), 'config.yaml');

/**
 * ConfigService is the single source of truth for all runtime configuration.
 *
 * Why this exists:
 *   - Centralises YAML loading and validation so no other service has to
 *     deal with file I/O or parsing errors.
 *   - Provides typed accessors for every configuration section.
 *   - Loads eagerly at module init so startup fails fast if config is wrong.
 */
@Injectable()
export class ConfigService implements OnModuleInit {
  private config!: ISailorScalerConfig;

  constructor(private readonly logger: LoggerService) {
    this.logger.setContext(ConfigService.name);
  }

  /**
   * Loads and validates configuration on module initialisation.
   * Throws immediately if the file is missing or validation fails.
   */
  public onModuleInit(): void {
    const configPath = process.env['SAILOR_SCALER_CONFIG'] ?? DEFAULT_CONFIG_PATH;

    this.logger.log(`Loading configuration from: ${configPath}`);

    if (!fs.existsSync(configPath)) {
      throw new ConfigFileNotFoundException(configPath);
    }

    const fileContent = fs.readFileSync(configPath, 'utf8');
    const parsed = yaml.load(fileContent);

    this.config = validateSailorScalerConfig(parsed);

    this.logger.log(
      `Configuration loaded. Nodes: [${Object.keys(this.config.nodes).join(', ')}] ` +
        `| Services: [${Object.keys(this.config.services).join(', ')}] ` +
        `| nginx configDir: ${this.config.nginx.configDir}`,
    );
  }

  /**
   * Returns the global tuning parameters.
   *
   * @returns `IGlobalConfig` with all threshold and timing values.
   */
  public getGlobalConfig(): IGlobalConfig {
    return this.config.global;
  }

  /**
   * Returns the configuration for a specific node.
   *
   * @param nodeId - The key as defined in config.yaml (e.g. "pi", "desktop").
   * @returns `INodeConfig` for the given node.
   * @throws `NodeNotFoundException` if the node does not exist.
   */
  public getNodeConfig(nodeId: string): INodeConfig {
    const node = this.config.nodes[nodeId];
    if (!node) {
      // Import lazily to avoid circular dep at module load time
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { NodeNotFoundException } = require('../common/exceptions/sailor-scaler.exception');
      throw new NodeNotFoundException(nodeId);
    }
    return node;
  }

  /**
   * Returns configuration for all nodes.
   *
   * @returns A record mapping nodeId → `INodeConfig`.
   */
  public getAllNodes(): Record<string, INodeConfig> {
    return this.config.nodes;
  }

  /**
   * Returns the configuration for a specific service.
   *
   * @param serviceName - The key as defined in config.yaml (e.g. "relayflow").
   * @returns `IServiceConfig` for the given service.
   * @throws `ServiceNotFoundException` if the service does not exist.
   */
  public getServiceConfig(serviceName: string): IServiceConfig {
    const service = this.config.services[serviceName];
    if (!service) {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { ServiceNotFoundException } = require('../common/exceptions/sailor-scaler.exception');
      throw new ServiceNotFoundException(serviceName);
    }
    return service;
  }

  /**
   * Returns configuration for all services.
   *
   * @returns A record mapping serviceName → `IServiceConfig`.
   */
  public getAllServices(): Record<string, IServiceConfig> {
    return this.config.services;
  }

  /**
   * Returns the nginx upstream file management configuration.
   *
   * @returns `INginxConfig` with configDir, reloadCommand, filePrefix, and statusPort.
   */
  public getNginxConfig(): INginxConfig {
    return this.config.nginx;
  }

  /**
   * Returns the metrics collection interval in milliseconds.
   */
  public getMetricsIntervalMs(): number {
    return this.config.global.metricsIntervalMs;
  }
}
