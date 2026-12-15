/** Tests only: reset every piece of per instance state (cache, throttle, client tunables). */
import { offCache } from "./cache";
import { resetClient } from "./client";
import { resetThrottle } from "./throttle";

export function resetOffState(): void {
  offCache.clear();
  resetThrottle();
  resetClient();
}
