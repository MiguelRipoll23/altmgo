import { Hono } from 'hono';
import type { AppBindings } from '../authentication.js';
import { requireAccount } from '../authentication.js';
import { readClientAddress } from '../clientAddress.js';
import { isIPv4 } from 'node:net';
import { publishAccountAddress, setCharacterAddress } from '../publicAddresses.js';

export const addressRoutes = new Hono<AppBindings>();

/**
 * Publishes the caller's address for each of their own characters that has a
 * connection row, which is what makes that game joinable from outside the network
 * the players share.
 *
 * It is a POST because it writes. The token is the whole permission: the characters
 * written are the account's own, and the only fact recorded is the address the
 * request arrived from.
 *
 * Nothing to publish to is not a failure — a character that has never connected has
 * no row to correct — so the page can publish silently on load and let the button
 * report the reason when the player asks for it.
 */
addressRoutes.post('/addresses', requireAccount, async (context) => {
  const address = readClientAddress(context);
  if (!address) {
    return context.json(
      {
        error:
          'Your address could not be read. The game only serves IPv4, so an IPv6 connection has nowhere to publish.',
      },
      400,
    );
  }

  const outcome = await publishAccountAddress(context.get('accountIdentifier'), address);

  return context.json({ address, published: outcome.published });
});

/**
 * Whether an address can be written as a place another player connects to.
 *
 * The unspecified, broadcast, multicast and loopback ranges are refused because no
 * other console can reach a host at any of them; a private range is allowed, since
 * players sharing one network join each other by exactly that address.
 */
function isReachableIpv4(address: string): boolean {
  if (!isIPv4(address)) {
    return false;
  }

  const [first = 0] = address.split('.').map(Number);

  return first !== 0 && first !== 127 && first < 224;
}

/**
 * Sets the external address of one of the caller's own characters to an address the
 * player typed, for a console that is not reachable at the address the browser was
 * seen at.
 */
addressRoutes.put('/account/characters/:identifier/address', requireAccount, async (context) => {
  const identifier = Number(context.req.param('identifier'));
  const body = (await context.req.json().catch(() => undefined)) as { address?: unknown } | undefined;
  const address = typeof body?.address === 'string' ? body.address.trim() : '';

  if (!Number.isInteger(identifier) || identifier <= 0) {
    return context.json({ error: 'No such character.' }, 404);
  }

  if (!isReachableIpv4(address)) {
    return context.json({ error: 'Enter an IPv4 address such as 203.0.113.7.' }, 400);
  }

  const written = await setCharacterAddress(context.get('accountIdentifier'), identifier, address);

  if (!written) {
    return context.json(
      { error: 'This character has no connection yet. Sign in to the game with it first.' },
      404,
    );
  }

  return context.json({ address });
});

/**
 * Sets one character back to the address this request arrives from, which is what
 * the sign-in would have written.
 */
addressRoutes.post('/account/characters/:identifier/address/detect', requireAccount, async (context) => {
  const identifier = Number(context.req.param('identifier'));
  const address = readClientAddress(context);

  if (!Number.isInteger(identifier) || identifier <= 0) {
    return context.json({ error: 'No such character.' }, 404);
  }

  if (!address) {
    return context.json({ error: 'Your address could not be read over IPv6. Type it instead.' }, 400);
  }

  const written = await setCharacterAddress(context.get('accountIdentifier'), identifier, address);

  if (!written) {
    return context.json(
      { error: 'This character has no connection yet. Sign in to the game with it first.' },
      404,
    );
  }

  return context.json({ address });
});
