/**
 * Typed interfaces for the SailorScaler configuration.
 *
 * These interfaces mirror the shape of config.yaml and are the canonical
 * source of truth for what configuration data looks like in TypeScript.
 * Keeping interfaces separate from the service lets consumers import just
 * the types without pulling in NestJS DI logic.
 */

/**
 * Per-node endpoint descriptor inside a service definition.
 */
export interface IServiceNodeConfig {
  /** Hostname or IP address where this service is reachable on this node */
  host: string;

  /** TCP port where the service listens */
  port: number;
}

/**
 * Configuration for a single proxied service.
 */
export interface IServiceConfig {
  /**
   * When true, SailorScaler is allowed to migrate this service to a secondary
   * node under high load. When false, it is always served from the primary.
   */
  scalable: boolean;

  /**
   * Map of nodeId → endpoint for this service.
   * Must contain at least one entry matching an entry in `nodes`.
   */
  nodes: Record<string, IServiceNodeConfig>;
}

/**
 * Configuration for a single homelab node.
 */
export interface INodeConfig {
  /** Hostname or IP address of this node */
  address: string;

  /**
   * When true, SailorScaler will never attempt to shut this node down.
   * Typically set to `true` for the Raspberry Pi.
   */
  alwaysOn: boolean;

  /**
   * When true, SailorScaler can wake this node using Wake-on-LAN.
   * Requires `mac` to be present.
   */
  wakeable: boolean;

  /**
   * MAC address used to send WoL magic packets.
   * Required when `wakeable` is true.
   */
  mac?: string;

  /**
   * UDP broadcast address for the WoL packet.
   * Defaults to '255.255.255.255' if omitted.
   */
  broadcastAddress?: string;
}

/**
 * Global tuning parameters for SailorScaler.
 */
export interface IGlobalConfig {
  /** Interval in milliseconds at which metrics are collected. Default: 1000 */
  metricsIntervalMs: number;

  /** CPU usage % that triggers scale-up consideration */
  cpuScaleUpThresholdPercent: number;

  /** CPU usage % that triggers scale-down consideration */
  cpuScaleDownThresholdPercent: number;

  /**
   * Number of consecutive metric samples that must exceed the scale-up
   * threshold before a scale-up action is initiated.
   */
  scaleUpSamples: number;

  /**
   * Number of consecutive metric samples that must be below the scale-down
   * threshold before a scale-down action is initiated.
   */
  scaleDownSamples: number;

  /**
   * Maximum seconds to wait for a woken node to become healthy.
   * If the node doesn't respond in time, scaling is aborted.
   */
  nodeWakeTimeoutSeconds: number;
}

/**
 * Configuration for nginx upstream file management.
 *
 * Why this exists:
 *   SailorScaler does NOT proxy HTTP requests itself. Instead it writes
 *   nginx `upstream {}` config files and reloads nginx to redirect traffic.
 *   This block tells SailorScaler where to write those files and how to
 *   trigger a reload.
 */
export interface INginxConfig {
  /**
   * Directory where nginx include files are stored.
   * SailorScaler will write one file per scalable service into this directory.
   * Default: '/etc/nginx/conf.d'
   */
  configDir: string;

  /**
   * Shell command to reload nginx after an upstream config change.
   * Default: 'sudo nginx -s reload'
   *
   * On most Raspberry Pi OS setups you need:
   *   echo 'sailor-scaler ALL=(ALL) NOPASSWD: /usr/sbin/nginx -s reload' \
   *     | sudo tee /etc/sudoers.d/sailor-scaler
   */
  reloadCommand: string;

  /**
   * Prefix prepended to generated config filenames.
   * e.g. prefix 'sailor-' + service 'relayflow' → 'sailor-relayflow.conf'
   * Default: 'sailor-'
   */
  filePrefix: string;

  /**
   * Port that nginx's health-check endpoint listens on (future use).
   * SailorScaler can verify nginx reloaded successfully by checking this port.
   * Default: 80
   */
  statusPort: number;
}

/**
 * Root shape of the parsed config.yaml.
 */
export interface ISailorScalerConfig {
  global: IGlobalConfig;
  nginx: INginxConfig;
  nodes: Record<string, INodeConfig>;
  services: Record<string, IServiceConfig>;
}
