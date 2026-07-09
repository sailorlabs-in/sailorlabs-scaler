/**
 * Interface contract for HealthChecker implementations.
 *
 * Why an interface?
 *   - Phase 2 introduces a HealthChecker that pings remote nodes.
 *   - Any future implementation (HTTP ping, TCP probe, Docker healthcheck)
 *     can be swapped in without modifying callers — just provide a new
 *     class that implements this interface and swap the DI token.
 */
export interface IHealthChecker {
  /**
   * Checks whether a remote node at the given address is reachable and healthy.
   *
   * @param address - Hostname or IP address to probe.
   * @param port    - TCP port to probe (defaults to 80).
   * @returns `true` if the node is reachable and healthy, `false` otherwise.
   */
  isNodeHealthy(address: string, port?: number): Promise<boolean>;

  /**
   * Polls a remote node until it becomes healthy or a timeout is reached.
   *
   * @param address         - Hostname or IP address to probe.
   * @param timeoutSeconds  - Maximum wait time in seconds.
   * @param intervalMs      - How often to probe (in milliseconds).
   * @param port            - TCP port to probe (defaults to 80).
   * @returns `true` if the node became healthy within the timeout.
   */
  waitUntilHealthy(
    address: string,
    timeoutSeconds: number,
    intervalMs?: number,
    port?: number,
  ): Promise<boolean>;
}
