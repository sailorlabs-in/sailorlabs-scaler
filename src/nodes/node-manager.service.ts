import { Injectable, OnModuleInit } from '@nestjs/common';
import { LoggerService } from '../common/logger/logger.service';
import { ConfigService } from '../config/config.service';
import { INodeManager, INodeState, NodeStatus } from './interfaces/node.interface';
import { NodeNotFoundException } from '../common/exceptions/sailor-scaler.exception';

/**
 * NodeManager is the central registry of all homelab nodes.
 *
 * Why this exists:
 *   - Avoids scattered node-state reads across multiple services.
 *   - Provides a single, consistent view of which nodes are available,
 *     waking, draining, or offline.
 *   - Future phases will update node status based on health checks and
 *     scaling events — all consumers read from this one registry.
 *
 * Phase 2 Status: STUB – initialises node states from config on startup;
 *   full state mutation logic will be implemented in Phase 3.
 */
@Injectable()
export class NodeManager implements INodeManager, OnModuleInit {
  /** In-memory registry: nodeId → INodeState */
  private readonly nodes: Map<string, INodeState> = new Map();

  constructor(
    private readonly configService: ConfigService,
    private readonly logger: LoggerService,
  ) {
    this.logger.setContext(NodeManager.name);
  }

  /**
   * Initialises the node registry from config on module startup.
   *
   * Every configured node starts with status `unknown` until the first
   * health check confirms its actual state.
   */
  public onModuleInit(): void {
    const allNodes = this.configService.getAllNodes();

    for (const [nodeId, config] of Object.entries(allNodes)) {
      const state: INodeState = {
        nodeId,
        config,
        status: 'unknown',
      };
      this.nodes.set(nodeId, state);
    }

    this.logger.log(
      `NodeManager initialised with ${this.nodes.size} node(s): ` +
        `[${Array.from(this.nodes.keys()).join(', ')}]`,
    );
  }

  /**
   * Returns the current runtime state of a node.
   *
   * @param nodeId - Node key from config.yaml.
   * @returns `INodeState` for the given node.
   * @throws `NodeNotFoundException` if the node is not registered.
   */
  public getNode(nodeId: string): INodeState {
    const node = this.nodes.get(nodeId);
    if (!node) {
      throw new NodeNotFoundException(nodeId);
    }
    return node;
  }

  /**
   * Returns the runtime state of all nodes.
   *
   * @returns Array of all `INodeState` entries.
   */
  public getAllNodes(): INodeState[] {
    return Array.from(this.nodes.values());
  }

  /**
   * Updates the operational status of a node.
   *
   * TODO (Phase 3):
   *   - Emit events via NestJS EventEmitter when status changes so that
   *     ScalerService and TrafficService can react without polling.
   *   - Record timestamps (e.g. `lastHealthyAt`, `wokeAt`) on relevant transitions.
   *
   * @param nodeId - Node key from config.yaml.
   * @param status - New operational status.
   * @throws `NodeNotFoundException` if the node is not registered.
   */
  public setNodeStatus(nodeId: string, status: NodeStatus): void {
    const node = this.nodes.get(nodeId);
    if (!node) {
      throw new NodeNotFoundException(nodeId);
    }

    const previous = node.status;
    node.status = status;

    if (status === 'online') {
      node.lastHealthyAt = new Date();
    }
    if (status === 'waking') {
      node.wokeAt = new Date();
    }

    this.logger.log(`Node "${nodeId}" status changed: ${previous} → ${status}`);
  }

  /**
   * Returns the IDs of all nodes that are currently `online`.
   *
   * @returns Array of online node IDs.
   */
  public getOnlineNodeIds(): string[] {
    return Array.from(this.nodes.values())
      .filter((n) => n.status === 'online')
      .map((n) => n.nodeId);
  }

  /**
   * Returns the ID of the primary (always-on) node.
   *
   * TODO (Phase 3):
   *   - Cache the primary node ID at init time rather than scanning each call.
   *
   * @returns Node ID of the `alwaysOn` node.
   * @throws `ConfigValidationException` if no always-on node exists.
   */
  public getPrimaryNodeId(): string {
    for (const [nodeId, state] of this.nodes) {
      if (state.config.alwaysOn) {
        return nodeId;
      }
    }

    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { ConfigValidationException } = require('../common/exceptions/sailor-scaler.exception');
    throw new ConfigValidationException('No node with alwaysOn=true found in configuration.');
  }
}
