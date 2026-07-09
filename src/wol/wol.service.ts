import { Injectable } from '@nestjs/common';
import { LoggerService } from '../common/logger/logger.service';
import { IWakeOnLanService, IWolOptions } from './interfaces/wol.interface';

/**
 * WakeOnLanService sends Wake-on-LAN magic packets to power on the desktop PC.
 *
 * Why this exists:
 *   - The `wake_on_lan` npm package uses Node.js callbacks internally.
 *   - This service wraps it in a Promise so the rest of the codebase
 *     can use async/await cleanly.
 *   - Isolating the WoL logic here means ScalerService doesn't need to
 *     know MAC addresses or broadcast addresses — it only calls `wake()`.
 *   - MAC address and broadcast address come from ConfigService (via
 *     ScalerService passing them in) rather than being hardcoded.
 *
 * Phase 2 Status: STUB – method signatures and TODO comments only.
 */
@Injectable()
export class WakeOnLanService implements IWakeOnLanService {
  constructor(private readonly logger: LoggerService) {
    this.logger.setContext(WakeOnLanService.name);
  }

  /**
   * Sends a Wake-on-LAN magic packet to wake a sleeping node.
   *
   * TODO (Phase 3):
   *   - Import `wake_on_lan` and call `wol.wake(mac, { address, port }, callback)`.
   *   - Wrap the callback in a Promise: resolve on success, reject on error.
   *   - On rejection, throw `WakeOnLanException` with the error reason.
   *   - Log the MAC and broadcast address for audit purposes.
   *   - Consider retrying once on failure before throwing.
   *
   * @param options - `IWolOptions` containing MAC and optional broadcast address.
   * @throws `WakeOnLanException` if the UDP packet could not be sent.
   */
  public async wake(options: IWolOptions): Promise<void> {
    // TODO: Implement WoL packet sending via wake_on_lan library
    this.logger.debug(
      `[STUB] WoL wake called for MAC "${options.mac}" ` +
        `via broadcast "${options.broadcastAddress ?? '255.255.255.255'}"`,
    );
    return Promise.resolve();
  }
}
