/**
 * Config DTOs are plain objects used to validate the parsed YAML at runtime.
 *
 * Why DTOs here (not class-validator decorators)?
 *   - systeminformation and js-yaml work entirely with plain objects.
 *   - We perform manual structural validation for maximum control and
 *     meaningful error messages without adding class-transformer overhead.
 *   - Each DTO has a corresponding static `validate()` method that throws
 *     a `ConfigValidationException` with precise field-level details.
 */

import { ConfigValidationException } from '../common/exceptions/sailor-scaler.exception';
import {
  IGlobalConfig,
  INginxConfig,
  INodeConfig,
  ISailorScalerConfig,
  IServiceConfig,
  IServiceNodeConfig,
} from './config.interface';

const DEFAULT_METRICS_INTERVAL_MS = 1000;
const DEFAULT_CPU_SCALE_UP_THRESHOLD = 75;
const DEFAULT_CPU_SCALE_DOWN_THRESHOLD = 30;
const DEFAULT_SCALE_UP_SAMPLES = 5;
const DEFAULT_SCALE_DOWN_SAMPLES = 10;
const DEFAULT_NODE_WAKE_TIMEOUT_SECONDS = 120;

const DEFAULT_NGINX_CONFIG_DIR = '/etc/nginx/conf.d';
const DEFAULT_NGINX_RELOAD_COMMAND = 'sudo nginx -s reload';
const DEFAULT_NGINX_FILE_PREFIX = 'sailor-';
const DEFAULT_NGINX_STATUS_PORT = 80;

/**
 * Validates and normalises the `global` block from config.yaml.
 *
 * @param raw - Raw parsed object (may be undefined / partially present).
 * @returns Validated and defaulted `IGlobalConfig`.
 */
export function validateGlobalConfig(raw: unknown): IGlobalConfig {
  const g = (raw ?? {}) as Partial<IGlobalConfig>;

  return {
    metricsIntervalMs: g.metricsIntervalMs ?? DEFAULT_METRICS_INTERVAL_MS,
    cpuScaleUpThresholdPercent: g.cpuScaleUpThresholdPercent ?? DEFAULT_CPU_SCALE_UP_THRESHOLD,
    cpuScaleDownThresholdPercent:
      g.cpuScaleDownThresholdPercent ?? DEFAULT_CPU_SCALE_DOWN_THRESHOLD,
    scaleUpSamples: g.scaleUpSamples ?? DEFAULT_SCALE_UP_SAMPLES,
    scaleDownSamples: g.scaleDownSamples ?? DEFAULT_SCALE_DOWN_SAMPLES,
    nodeWakeTimeoutSeconds: g.nodeWakeTimeoutSeconds ?? DEFAULT_NODE_WAKE_TIMEOUT_SECONDS,
  };
}

/**
 * Validates a single node's configuration block.
 *
 * @param nodeId - Key in the `nodes` map.
 * @param raw    - Raw parsed object for this node.
 * @returns Validated `INodeConfig`.
 * @throws ConfigValidationException when required fields are missing.
 */
export function validateNodeConfig(nodeId: string, raw: unknown): INodeConfig {
  if (typeof raw !== 'object' || raw === null) {
    throw new ConfigValidationException(`nodes.${nodeId} must be an object.`);
  }

  const n = raw as Record<string, unknown>;

  if (typeof n['address'] !== 'string' || n['address'].trim() === '') {
    throw new ConfigValidationException(
      `nodes.${nodeId}.address is required and must be a non-empty string.`,
    );
  }

  const wakeable = Boolean(n['wakeable']);
  if (wakeable && (typeof n['mac'] !== 'string' || n['mac'].trim() === '')) {
    throw new ConfigValidationException(`nodes.${nodeId}.mac is required when wakeable is true.`);
  }

  return {
    address: n['address'] as string,
    alwaysOn: Boolean(n['alwaysOn']),
    wakeable,
    mac: typeof n['mac'] === 'string' ? n['mac'] : undefined,
    broadcastAddress:
      typeof n['broadcastAddress'] === 'string' ? n['broadcastAddress'] : '255.255.255.255',
  };
}

/**
 * Validates a single service-node endpoint block.
 *
 * @param serviceName - Parent service key.
 * @param nodeId      - Node key within the service.
 * @param raw         - Raw parsed object for this endpoint.
 * @returns Validated `IServiceNodeConfig`.
 * @throws ConfigValidationException on missing/invalid fields.
 */
export function validateServiceNodeConfig(
  serviceName: string,
  nodeId: string,
  raw: unknown,
): IServiceNodeConfig {
  if (typeof raw !== 'object' || raw === null) {
    throw new ConfigValidationException(
      `services.${serviceName}.nodes.${nodeId} must be an object.`,
    );
  }

  const sn = raw as Record<string, unknown>;

  if (typeof sn['host'] !== 'string' || sn['host'].trim() === '') {
    throw new ConfigValidationException(
      `services.${serviceName}.nodes.${nodeId}.host is required.`,
    );
  }

  const port = Number(sn['port']);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new ConfigValidationException(
      `services.${serviceName}.nodes.${nodeId}.port must be an integer between 1 and 65535.`,
    );
  }

  return { host: sn['host'] as string, port };
}

/**
 * Validates a single service configuration block.
 *
 * @param serviceName - Key in the `services` map.
 * @param raw         - Raw parsed object for this service.
 * @returns Validated `IServiceConfig`.
 * @throws ConfigValidationException on missing/invalid fields.
 */
export function validateServiceConfig(serviceName: string, raw: unknown): IServiceConfig {
  if (typeof raw !== 'object' || raw === null) {
    throw new ConfigValidationException(`services.${serviceName} must be an object.`);
  }

  const s = raw as Record<string, unknown>;

  if (typeof s['nodes'] !== 'object' || s['nodes'] === null) {
    throw new ConfigValidationException(
      `services.${serviceName}.nodes must be an object with at least one entry.`,
    );
  }

  const rawNodes = s['nodes'] as Record<string, unknown>;
  const validatedNodes: Record<string, IServiceNodeConfig> = {};

  for (const nodeId of Object.keys(rawNodes)) {
    validatedNodes[nodeId] = validateServiceNodeConfig(serviceName, nodeId, rawNodes[nodeId]);
  }

  if (Object.keys(validatedNodes).length === 0) {
    throw new ConfigValidationException(
      `services.${serviceName}.nodes must have at least one entry.`,
    );
  }

  return {
    scalable: Boolean(s['scalable']),
    nodes: validatedNodes,
  };
}

/**
 * Validates and normalises the `nginx` block from config.yaml.
 *
 * The entire block is optional — all fields fall back to sensible defaults
 * so users can get started without adding a `nginx:` section at all.
 *
 * @param raw - Raw parsed object (may be undefined / partially present).
 * @returns Validated and defaulted `INginxConfig`.
 */
export function validateNginxConfig(raw: unknown): INginxConfig {
  const n = (raw ?? {}) as Partial<INginxConfig>;

  return {
    configDir:
      typeof n.configDir === 'string' && n.configDir.trim() !== ''
        ? n.configDir.trim()
        : DEFAULT_NGINX_CONFIG_DIR,
    reloadCommand:
      typeof n.reloadCommand === 'string' && n.reloadCommand.trim() !== ''
        ? n.reloadCommand.trim()
        : DEFAULT_NGINX_RELOAD_COMMAND,
    filePrefix:
      typeof n.filePrefix === 'string' ? n.filePrefix : DEFAULT_NGINX_FILE_PREFIX,
    statusPort:
      typeof n.statusPort === 'number' && n.statusPort > 0
        ? n.statusPort
        : DEFAULT_NGINX_STATUS_PORT,
  };
}

/**
 * Validates the entire parsed config.yaml object.
 *
 * @param raw - Result of `yaml.load(fileContent)`.
 * @returns Fully validated `ISailorScalerConfig`.
 * @throws ConfigValidationException on any structural or type error.
 */
export function validateSailorScalerConfig(raw: unknown): ISailorScalerConfig {
  if (typeof raw !== 'object' || raw === null) {
    throw new ConfigValidationException(
      'Configuration file must be a YAML object at the root level.',
    );
  }

  const root = raw as Record<string, unknown>;

  if (typeof root['nodes'] !== 'object' || root['nodes'] === null) {
    throw new ConfigValidationException('Top-level "nodes" key is required and must be an object.');
  }

  if (typeof root['services'] !== 'object' || root['services'] === null) {
    throw new ConfigValidationException(
      'Top-level "services" key is required and must be an object.',
    );
  }

  const rawNodes = root['nodes'] as Record<string, unknown>;
  const validatedNodes: Record<string, INodeConfig> = {};
  for (const nodeId of Object.keys(rawNodes)) {
    validatedNodes[nodeId] = validateNodeConfig(nodeId, rawNodes[nodeId]);
  }

  const rawServices = root['services'] as Record<string, unknown>;
  const validatedServices: Record<string, IServiceConfig> = {};
  for (const serviceName of Object.keys(rawServices)) {
    validatedServices[serviceName] = validateServiceConfig(serviceName, rawServices[serviceName]);
  }

  return {
    global: validateGlobalConfig(root['global']),
    nginx: validateNginxConfig(root['nginx']),
    nodes: validatedNodes,
    services: validatedServices,
  };
}
