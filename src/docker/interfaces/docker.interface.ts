import Dockerode from 'dockerode';

/**
 * Represents the running state of a Docker container.
 */
export interface IContainerState {
  /** Container ID (short or full) */
  id: string;

  /** Human-readable container name */
  name: string;

  /** Docker status string (e.g. "running", "exited", "paused") */
  status: string;

  /** Container image tag */
  image: string;
}

/**
 * Options for starting a service on a remote Docker daemon.
 */
export interface IStartServiceOptions {
  /** Logical service name (matches config.yaml services key) */
  serviceName: string;

  /** Remote Docker daemon address (TCP: "tcp://host:2375") */
  daemonAddress: string;

  /** Image to use if the container needs to be created */
  image: string;

  /** Port bindings: host port → container port */
  portBindings?: Record<string, number>;

  /** Environment variables to pass to the container */
  env?: Record<string, string>;
}

/**
 * Contract for interacting with Docker daemons on local and remote nodes.
 *
 * Why this interface exists:
 *   - DockerService wraps Dockerode so call sites don't depend on the
 *     Dockerode API directly — swapping the client library only requires
 *     changing DockerService.
 *   - Remote daemon operations (desktop PC) and local operations (Pi)
 *     use the same interface, making ScalerService agnostic about which
 *     node it is managing.
 */
export interface IDockerService {
  /**
   * Retrieves the current state of all containers on a Docker daemon.
   *
   * @param daemonAddress - Docker daemon TCP address.
   * @returns Array of container states.
   */
  listContainers(daemonAddress: string): Promise<IContainerState[]>;

  /**
   * Starts a service container on the specified Docker daemon.
   *
   * @param options - Service start configuration.
   * @returns The container ID of the started container.
   */
  startService(options: IStartServiceOptions): Promise<string>;

  /**
   * Stops and removes a service container on the specified Docker daemon.
   *
   * @param daemonAddress - Docker daemon TCP address.
   * @param containerId   - ID of the container to stop.
   */
  stopService(daemonAddress: string, containerId: string): Promise<void>;

  /**
   * Creates a Dockerode client connected to the specified daemon.
   *
   * @param daemonAddress - Docker daemon address.
   * @returns Configured Dockerode instance.
   */
  createClient(daemonAddress: string): Dockerode;
}
