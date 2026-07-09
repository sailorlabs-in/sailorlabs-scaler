/**
 * Proxy routing interfaces.
 *
 * These define the data shapes ProxyService needs to forward HTTP requests
 * to the correct backend node, independent of the underlying proxy library.
 */

/**
 * Represents a single backend target that the proxy can route to.
 */
export interface IProxyTarget {
  /** Logical node identifier (matches config.yaml nodes key) */
  nodeId: string;

  /** Hostname or IP of the backend */
  host: string;

  /** Port the backend listens on */
  port: number;

  /**
   * Relative weight for weighted round-robin load balancing.
   * Higher value = more requests routed here.
   * Default: 1
   */
  weight: number;
}

/**
 * Describes which targets are currently active for a service.
 */
export interface IServiceRoutingConfig {
  /** Logical service name */
  serviceName: string;

  /** Active backend targets for this service */
  targets: IProxyTarget[];
}

/**
 * Contract for the reverse proxy service.
 *
 * ProxyService is responsible for:
 *   - Receiving incoming HTTP requests.
 *   - Selecting a backend target using the active routing configuration.
 *   - Forwarding the request and piping the response back.
 *
 * The interface is separate from the implementation so TrafficService
 * can update routing config without knowing how the proxy works internally.
 */
export interface IProxyService {
  /**
   * Starts listening for incoming HTTP requests on the specified port.
   *
   * @param port - Port to bind the proxy server to.
   */
  start(port: number): Promise<void>;

  /**
   * Stops the proxy server gracefully.
   */
  stop(): Promise<void>;

  /**
   * Updates the routing configuration for a specific service.
   * The proxy will use the new targets for subsequent requests.
   *
   * @param config - New routing configuration to apply.
   */
  updateRoutingConfig(config: IServiceRoutingConfig): void;

  /**
   * Returns the current routing configuration for all services.
   *
   * @returns Map of serviceName → `IServiceRoutingConfig`.
   */
  getCurrentRoutingConfigs(): Map<string, IServiceRoutingConfig>;
}
