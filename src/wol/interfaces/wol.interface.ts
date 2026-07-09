/**
 * Wake-on-LAN interfaces.
 */

/**
 * Options for sending a Wake-on-LAN magic packet.
 */
export interface IWolOptions {
  /** Target MAC address (colon-separated, e.g. "d8:bb:c1:0e:63:a0") */
  mac: string;

  /**
   * UDP broadcast address for the WoL packet.
   * Defaults to "255.255.255.255" if not provided.
   */
  broadcastAddress?: string;

  /**
   * UDP port for the WoL packet.
   * Standard ports are 7 and 9. Defaults to 9.
   */
  port?: number;
}

/**
 * Contract for sending Wake-on-LAN magic packets.
 *
 * Why an interface:
 *   - The underlying `wake_on_lan` npm package uses callbacks internally.
 *   - By wrapping it behind an interface, future phases can swap to a
 *     different WoL implementation (e.g. raw UDP socket) without any
 *     change to ScalerService.
 */
export interface IWakeOnLanService {
  /**
   * Sends a Wake-on-LAN magic packet to the specified MAC address.
   *
   * @param options - WoL packet configuration.
   * @throws `WakeOnLanException` if the packet could not be sent.
   */
  wake(options: IWolOptions): Promise<void>;
}
