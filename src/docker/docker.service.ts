import { Injectable } from '@nestjs/common';
import Dockerode from 'dockerode';
import { LoggerService } from '../common/logger/logger.service';
import {
  IContainerState,
  IDockerService,
  IStartServiceOptions,
} from './interfaces/docker.interface';

/**
 * DockerService provides an abstraction over the Dockerode library for
 * managing containers on both local (Raspberry Pi) and remote (desktop PC)
 * Docker daemons.
 *
 * Why this exists:
 *   - When traffic needs to be migrated to the desktop PC, ScalerService
 *     needs to ensure the required containers are running there.
 *   - All Dockerode-specific code is isolated here so the rest of the
 *     application is decoupled from the Docker client implementation.
 *   - Supports both Unix socket (local) and TCP (remote) daemon connections.
 *
 * Phase 2 Status: STUB – method signatures and TODO comments only.
 */
@Injectable()
export class DockerService implements IDockerService {
  constructor(private readonly logger: LoggerService) {
    this.logger.setContext(DockerService.name);
  }

  /**
   * Retrieves the current state of all containers on a given Docker daemon.
   *
   * TODO (Phase 3):
   *   - Call `createClient(daemonAddress).listContainers({ all: true })`.
   *   - Map Dockerode container info to `IContainerState`.
   *   - Handle connection errors (ECONNREFUSED) and throw meaningful exceptions.
   *
   * @param daemonAddress - Dockerode-compatible daemon address.
   * @returns Array of `IContainerState` objects.
   */
  public async listContainers(daemonAddress: string): Promise<IContainerState[]> {
    // TODO: Implement via Dockerode client
    this.logger.debug(`[STUB] listContainers called for daemon: ${daemonAddress}`);
    return Promise.resolve([]);
  }

  /**
   * Starts a service container on the target Docker daemon.
   *
   * TODO (Phase 3):
   *   - Check if a container for the service is already running.
   *   - If not, create it with the configured image, port bindings, and env vars.
   *   - Start the container and return its ID.
   *   - Handle image pull if the image is not present locally on the target node.
   *
   * @param options - `IStartServiceOptions` describing the desired container.
   * @returns The Docker container ID string.
   */
  public async startService(options: IStartServiceOptions): Promise<string> {
    // TODO: Implement container start logic
    this.logger.debug(
      `[STUB] startService called for service "${options.serviceName}" on daemon "${options.daemonAddress}"`,
    );
    return Promise.resolve('stub-container-id');
  }

  /**
   * Stops and removes a container on the target Docker daemon.
   *
   * TODO (Phase 3):
   *   - Stop the container gracefully (SIGTERM, then SIGKILL after timeout).
   *   - Remove the container after it has stopped.
   *   - Log warnings if the container is already stopped before calling stop.
   *
   * @param daemonAddress - Docker daemon address.
   * @param containerId   - ID of the container to stop.
   */
  public async stopService(
    daemonAddress: string,
    containerId: string,
  ): Promise<void> {
    // TODO: Implement container stop/remove logic
    this.logger.debug(
      `[STUB] stopService called for container "${containerId}" on daemon "${daemonAddress}"`,
    );
    return Promise.resolve();
  }

  /**
   * Creates a Dockerode client connected to the specified daemon.
   *
   * Supports:
   *   - Unix socket: `unix:///var/run/docker.sock` (local)
   *   - TCP: `tcp://192.168.1.50:2375` (remote, no TLS)
   *   - TCP+TLS: future support via cert paths in config
   *
   * TODO (Phase 3):
   *   - Parse TCP vs socket address.
   *   - Add TLS certificate support from config when `tls: true` is set on the node.
   *
   * @param daemonAddress - Docker daemon address string.
   * @returns A configured `Dockerode` instance.
   */
  public createClient(daemonAddress: string): Dockerode {
    // TODO: Parse address type and configure accordingly
    this.logger.debug(`[STUB] createClient called for daemon: ${daemonAddress}`);
    return new Dockerode({ socketPath: '/var/run/docker.sock' });
  }
}
