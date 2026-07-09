import { INodeConfig } from '../../config/config.interface';

/**
 * The operational state of a node at runtime.
 *
 * - `online`   : Node is reachable and serving traffic.
 * - `offline`  : Node is unreachable (powered off or network issue).
 * - `waking`   : WoL packet has been sent; waiting for the node to boot.
 * - `draining` : Traffic is being moved away; node will be shut down soon.
 * - `unknown`  : State has not yet been determined (app just started).
 */
export type NodeStatus =
  | 'online'
  | 'offline'
  | 'waking'
  | 'draining'
  | 'unknown';

/**
 * Runtime representation of a node, combining config with live state.
 */
export interface INodeState {
  /** Node identifier as defined in config.yaml */
  nodeId: string;

  /** Static configuration from config.yaml */
  config: INodeConfig;

  /** Live operational state */
  status: NodeStatus;

  /**
   * Timestamp of the last successful health check.
   * `undefined` if the node has never been confirmed healthy.
   */
  lastHealthyAt?: Date;

  /**
   * Timestamp when the WoL packet was sent.
   * `undefined` if the node has never been woken this session.
   */
  wokeAt?: Date;
}

/**
 * Contract for NodeManager — the registry of all known nodes.
 *
 * Why this exists:
 *   - Multiple services (ScalerService, HealthCheckerService, TrafficService)
 *     need to read and mutate node state.
 *   - Centralising state in NodeManager prevents race conditions where two
 *     services disagree on whether a node is online.
 *   - It is the single source of truth for "which nodes exist and what are
 *     they doing right now."
 */
export interface INodeManager {
  /**
   * Returns the current state of a specific node.
   *
   * @param nodeId - Node key from config.yaml.
   * @returns `INodeState` for the given node.
   * @throws `NodeNotFoundException` if the node ID is not in config.
   */
  getNode(nodeId: string): INodeState;

  /**
   * Returns the runtime state of all known nodes.
   *
   * @returns Array of `INodeState` for every configured node.
   */
  getAllNodes(): INodeState[];

  /**
   * Updates the operational status of a node.
   *
   * @param nodeId - Node key from config.yaml.
   * @param status - New status to set.
   */
  setNodeStatus(nodeId: string, status: NodeStatus): void;

  /**
   * Returns the IDs of all nodes that are currently `online`.
   *
   * @returns Array of online node IDs.
   */
  getOnlineNodeIds(): string[];

  /**
   * Returns the ID of the primary (always-on) node.
   *
   * @returns Node ID of the node with `alwaysOn: true` in config.
   * @throws `ConfigValidationException` if no always-on node is configured.
   */
  getPrimaryNodeId(): string;
}
