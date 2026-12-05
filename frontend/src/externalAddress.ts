import { ApiError } from './api';

/**
 * The address this browser leaves the house by, asked of a service outside the
 * network the backend lives on.
 *
 * The backend can only name the address a request arrived from, and a browser on
 * the tailnet reaches the API from a `100.64/10` address: publishing that would
 * name a host no console outside the tailnet can reach. A player's browser and
 * console leave the house by the same public address, so the browser is the one
 * asked — and it asks a service that answers with the address it saw the request
 * come from, which is the only thing that knows it.
 *
 * `api4` is the service's IPv4-only name. The game stores the public address in a
 * sixteen-byte field, so a browser on a dual-stack network must not be answered
 * with the IPv6 address it may also have.
 */
const DetectionEndpoint = 'https://api4.ipify.org?format=json';

/**
 * The browser's public IPv4 address, or a refusal the page can show in place of
 * one. The message is written for the player, who can always type the address
 * instead of having it detected.
 */
export async function detectExternalAddress(): Promise<string> {
  let response: Response;

  try {
    response = await fetch(DetectionEndpoint, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    throw new ApiError('Could not reach the address service. Type your address instead.', 0);
  }

  const payload = (await response.json().catch(() => undefined)) as { ip?: unknown } | undefined;
  const address = typeof payload?.ip === 'string' ? payload.ip.trim() : '';

  if (!response.ok || !isIpv4(address)) {
    throw new ApiError('Could not detect a public IPv4 address. Type it instead.', 0);
  }

  return address;
}

/** Whether a value is four dotted decimal octets, which is all the game stores. */
function isIpv4(address: string): boolean {
  const octets = address.split('.');

  return (
    octets.length === 4 &&
    octets.every((octet) => /^\d{1,3}$/.test(octet) && Number(octet) <= 255)
  );
}
