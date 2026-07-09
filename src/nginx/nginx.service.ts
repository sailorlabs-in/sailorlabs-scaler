import { Injectable, OnModuleInit } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { LoggerService } from '../common/logger/logger.service';
import { ConfigService } from '../config/config.service';
import { INginxConfig } from '../config/config.interface';
import { IProxyTarget } from '../proxy/interfaces/proxy.interface';
import { INginxService, INginxUpstreamFile } from './interfaces/nginx.interface';
import { SailorScalerException } from '../common/exceptions/sailor-scaler.exception';

const execFileAsync = promisify(execFile);

/**
 * NginxService manages nginx upstream configuration files and reloads.
 *
 * Why this exists:
 *   - nginx is the actual reverse proxy. SailorScaler's job is to tell nginx
 *     *where* to send traffic, not to proxy the traffic itself.
 *   - When the desktop PC comes online, SailorScaler writes a new nginx
 *     upstream file containing both the Pi and desktop as backends (with
 *     weights), then calls `nginx -s reload`. nginx gracefully migrates
 *     traffic without dropping a single in-flight request.
 *   - When scaling back down, SailorScaler writes a Pi-only upstream file
 *     and reloads nginx again, then shuts the desktop off.
 *   - Using `child_process.execFile` (not `exec`) means no shell is spawned —
 *     the reload command is executed directly, preventing shell injection.
 *
 * Generated file location:
 *   {nginx.configDir}/{nginx.filePrefix}{serviceName}.conf
 *   e.g. /etc/nginx/conf.d/sailor-relayflow.conf
 *
 * Example generated content (scaled out):
 *   upstream relayflow_upstream {
 *       server localhost:3000    weight=1;  # pi
 *       server 192.168.1.2:3000  weight=9;  # desktop
 *   }
 */
@Injectable()
export class NginxService implements INginxService, OnModuleInit {
  private nginxConfig!: INginxConfig;

  /** Tracks the last written upstream file per service (in-memory, this session) */
  private readonly upstreamFiles: Map<string, INginxUpstreamFile> = new Map();

  constructor(
    private readonly configService: ConfigService,
    private readonly logger: LoggerService,
  ) {
    this.logger.setContext(NginxService.name);
  }

  /**
   * On startup, reads the nginx config and verifies the configDir exists and
   * is writable. Logs a warning (does not throw) if it's not — SailorScaler
   * can still run and collect metrics even if nginx isn't present on a dev
   * machine.
   */
  public onModuleInit(): void {
    this.nginxConfig = this.configService.getNginxConfig();
    const { configDir } = this.nginxConfig;

    if (!fs.existsSync(configDir)) {
      this.logger.warn(
        `nginx configDir "${configDir}" does not exist. ` +
          `Upstream files cannot be written until this directory is created. ` +
          `This is expected in development environments without nginx.`,
      );
      return;
    }

    try {
      fs.accessSync(configDir, fs.constants.W_OK);
      this.logger.log(`nginx configDir "${configDir}" is writable. Ready to manage upstreams.`);
    } catch {
      this.logger.warn(
        `nginx configDir "${configDir}" exists but is NOT writable by the current user. ` +
          `Upstream files will fail to write. Fix permissions or run as root.`,
      );
    }
  }

  /**
   * Builds the nginx `upstream {}` block content for a service, writes it
   * to `{configDir}/{filePrefix}{serviceName}.conf`, then reloads nginx.
   *
   * Targets with weight <= 0 are excluded from the upstream block so they
   * receive no traffic. nginx requires at least one server entry; if all
   * weights are 0 the primary target is always kept.
   *
   * @param serviceName - Logical service name (e.g. "relayflow").
   * @param targets     - Backend targets with weights.
   */
  public async applyUpstream(serviceName: string, targets: IProxyTarget[]): Promise<void> {
    const content = this.buildUpstreamContent(serviceName, targets);
    const filePath = this.resolveConfigFilePath(serviceName);

    this.logger.log(
      `Writing nginx upstream config for "${serviceName}" → ${filePath}\n${content}`,
    );

    try {
      await fs.promises.writeFile(filePath, content, { encoding: 'utf8' });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      throw new SailorScalerException(
        `Failed to write nginx upstream config for "${serviceName}" to "${filePath}": ${message}`,
        500,
        'NGINX_WRITE_FAILED',
      );
    }

    this.upstreamFiles.set(serviceName, {
      filePath,
      content,
      writtenAt: new Date(),
    });

    await this.reloadNginx();
  }

  /**
   * Reloads nginx by running the configured `reloadCommand`.
   *
   * The command is split on whitespace and passed to `execFile` as an array
   * so no shell is spawned. This prevents shell injection and is safer than
   * using `child_process.exec`.
   *
   * Example: 'sudo nginx -s reload'
   *   → execFile('sudo', ['nginx', '-s', 'reload'])
   *
   * @throws `SailorScalerException` if the command exits with a non-zero code.
   */
  public async reloadNginx(): Promise<void> {
    const { reloadCommand } = this.nginxConfig;
    const [cmd, ...args] = reloadCommand.trim().split(/\s+/);

    this.logger.log(`Reloading nginx: ${reloadCommand}`);

    try {
      const { stdout, stderr } = await execFileAsync(cmd, args);

      if (stdout) {
        this.logger.debug(`nginx reload stdout: ${stdout.trim()}`);
      }
      if (stderr) {
        // nginx writes "signal process started" to stderr on success — that's normal
        this.logger.debug(`nginx reload stderr: ${stderr.trim()}`);
      }

      this.logger.log('nginx reloaded successfully.');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      throw new SailorScalerException(
        `nginx reload failed (command: "${reloadCommand}"): ${message}`,
        500,
        'NGINX_RELOAD_FAILED',
      );
    }
  }

  /**
   * Returns the upstream file info for a service written during this session.
   *
   * @param serviceName - Logical service name.
   * @returns `INginxUpstreamFile` or `null` if not yet written.
   */
  public getUpstreamFileInfo(serviceName: string): INginxUpstreamFile | null {
    return this.upstreamFiles.get(serviceName) ?? null;
  }

  /**
   * Generates the nginx `upstream {}` block content for a service.
   *
   * Format:
   * ```
   * # Managed by SailorScaler — do not edit manually.
   * # Last updated: <ISO timestamp>
   * upstream relayflow_upstream {
   *     server localhost:3000    weight=1;  # pi
   *     server 192.168.1.2:3000  weight=9;  # desktop
   * }
   * ```
   *
   * Targets with weight <= 0 are omitted. If all targets have weight 0,
   * the first target is kept as a fallback to avoid an invalid config.
   *
   * @param serviceName - Logical service name.
   * @param targets     - Backend targets with weights.
   * @returns Nginx upstream config block as a string.
   */
  public buildUpstreamContent(serviceName: string, targets: IProxyTarget[]): string {
    const upstreamName = `${serviceName}_upstream`;

    // Filter to only active targets (weight > 0)
    let activeTargets = targets.filter((t) => t.weight > 0);

    // Safety: keep at least one target so nginx config is always valid
    if (activeTargets.length === 0 && targets.length > 0) {
      activeTargets = [targets[0]];
      this.logger.warn(
        `All targets for "${serviceName}" have weight=0. ` +
          `Falling back to first target: ${targets[0].host}:${targets[0].port}`,
      );
    }

    const maxHostLen = Math.max(...activeTargets.map((t) => `${t.host}:${t.port}`.length));

    const serverLines = activeTargets
      .map((t) => {
        const hostPort = `${t.host}:${t.port}`;
        const padding = ' '.repeat(maxHostLen - hostPort.length + 4);
        return `    server ${hostPort}${padding}weight=${t.weight};  # ${t.nodeId}`;
      })
      .join('\n');

    return [
      `# Managed by SailorScaler — do not edit manually.`,
      `# Last updated: ${new Date().toISOString()}`,
      `upstream ${upstreamName} {`,
      serverLines,
      `}`,
      ``,
    ].join('\n');
  }

  /**
   * Resolves the full file path for a service's nginx upstream config file.
   *
   * @param serviceName - Logical service name.
   * @returns Absolute path to the config file.
   */
  private resolveConfigFilePath(serviceName: string): string {
    const { configDir, filePrefix } = this.nginxConfig;
    return path.join(configDir, `${filePrefix}${serviceName}.conf`);
  }
}
