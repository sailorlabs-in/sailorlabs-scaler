import { IProxyTarget } from '../../proxy/interfaces/proxy.interface';

/**
 * Represents one generated nginx upstream config file on disk.
 */
export interface INginxUpstreamFile {
  /** Full path to the generated file */
  filePath: string;

  /** Content that was written to the file */
  content: string;

  /** When the file was last written */
  writtenAt: Date;
}

/**
 * Contract for NginxService.
 *
 * Why this interface exists:
 *   - SailorScaler does NOT proxy HTTP traffic itself. nginx handles all
 *     reverse-proxy concerns (SSL, keepalive, buffering, access logs).
 *   - NginxService is the bridge between SailorScaler's scaling decisions
 *     and nginx's routing configuration.
 *   - When scaling out, NginxService adds the desktop backend to the nginx
 *     upstream block and reloads nginx. When scaling back in, it removes it.
 *   - The interface decouples TrafficService from the file-system/shell
 *     details so the implementation can be swapped (e.g. nginx Plus API)
 *     without touching callers.
 */
export interface INginxService {
  /**
   * Generates and writes an nginx `upstream {}` config file for a service,
   * then reloads nginx so the change takes effect immediately.
   *
   * The file is written to `{configDir}/{filePrefix}{serviceName}.conf`.
   * nginx performs a graceful reload — in-flight requests are not dropped.
   *
   * @param serviceName - Logical service name (e.g. "relayflow").
   * @param targets     - List of backend targets with weights.
   *                      Targets with weight=0 are excluded from the file.
   */
  applyUpstream(serviceName: string, targets: IProxyTarget[]): Promise<void>;

  /**
   * Reloads nginx without changing any upstream config files.
   * Useful as a standalone operation when nginx config has been
   * modified externally.
   *
   * @throws `SailorScalerException` if the reload command exits non-zero.
   */
  reloadNginx(): Promise<void>;

  /**
   * Returns the nginx upstream config file info for a service.
   * Returns `null` if the file has not yet been written this session.
   *
   * @param serviceName - Logical service name.
   * @returns `INginxUpstreamFile` or `null`.
   */
  getUpstreamFileInfo(serviceName: string): INginxUpstreamFile | null;

  /**
   * Generates the raw nginx `upstream {}` block content for a service
   * without writing it to disk.
   *
   * Useful for testing or logging the expected config before applying it.
   *
   * @param serviceName - Logical service name.
   * @param targets     - Backend targets with weights.
   * @returns Nginx upstream config block as a string.
   */
  buildUpstreamContent(serviceName: string, targets: IProxyTarget[]): string;
}
