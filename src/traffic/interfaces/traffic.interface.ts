import { IProxyTarget } from '../../proxy/interfaces/proxy.interface';

/**
 * Describes the desired traffic distribution for a service across nodes.
 */
export interface ITrafficDistribution {
  /** Logical service name */
  serviceName: string;

  /**
   * Array of targets with weights.
   * The proxy uses these weights to implement weighted round-robin routing.
   */
  targets: IProxyTarget[];
}

/**
 * Represents a named traffic routing strategy/mode.
 *
 * - `primary-only`  : All traffic goes to the always-on (Pi) node.
 * - `scaled-out`    : Most traffic goes to the desktop; Pi handles overflow.
 * - `draining`      : Traffic is gradually moved back to the Pi.
 */
export type TrafficMode = 'primary-only' | 'scaled-out' | 'draining';

/**
 * Contract for the traffic management service.
 *
 * TrafficService orchestrates how request load is distributed across nodes.
 * It works at the routing level — it doesn't know about Docker or WoL —
 * it simply tells ProxyService how to weight its targets.
 */
export interface ITrafficService {
  /**
   * Shifts all traffic for a service to the primary (always-on) node.
   * Used on startup and after scale-down completes.
   *
   * @param serviceName - Service to configure.
   */
  routeToPrimary(serviceName: string): Promise<void>;

  /**
   * Shifts most traffic to the secondary (desktop) node.
   * Called after the desktop is confirmed healthy.
   *
   * @param serviceName        - Service to configure.
   * @param primaryWeight      - Relative weight for primary node.
   * @param secondaryWeight    - Relative weight for secondary node.
   */
  routeToSecondary(
    serviceName: string,
    primaryWeight: number,
    secondaryWeight: number,
  ): Promise<void>;

  /**
   * Gradually moves traffic back to the primary node.
   * Used during the drain phase before shutting down the desktop.
   *
   * @param serviceName    - Service to configure.
   * @param stepMs         - Time between each step (milliseconds).
   * @param steps          - Number of steps in the drain sequence.
   */
  drainTowardsPrimary(
    serviceName: string,
    stepMs: number,
    steps: number,
  ): Promise<void>;

  /**
   * Returns the current traffic mode for a service.
   *
   * @param serviceName - Service to query.
   * @returns Current `TrafficMode`.
   */
  getCurrentMode(serviceName: string): TrafficMode;
}
