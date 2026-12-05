import { Hono } from 'hono';
import type { AppBindings } from '../authentication.js';
import { requireAccount } from '../authentication.js';
import { isReachableIpv4, parseDeclaredAddress, readClientAddress } from '../clientAddress.js';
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
 * Sets one character back to the address the browser detected, which is what the
 * sign-in would have written.
 *
 * The address comes in the body because detection happens in the browser, against
 * a service outside the tailnet: the address this request arrived from is the
 * tailnet's when the browser is on it, and that is the one address the game cannot
 * be joined at. A request that carries none falls back to the connection itself,
 * which is right for a caller already on the open internet.
 */
addressRoutes.post('/account/characters/:identifier/address/detect', requireAccount, async (context) => {
  const identifier = Number(context.req.param('identifier'));
  const body = (await context.req.json().catch(() => undefined)) as { address?: unknown } | undefined;

  if (!Number.isInteger(identifier) || identifier <= 0) {
    return context.json({ error: 'No such character.' }, 404);
  }

  const address =
    body === undefined ? readClientAddress(context) : parseDeclaredAddress(body.address);

  if (!address) {
    return context.json(
      { error: 'Could not detect a public IPv4 address. Type it instead.' },
      400,
    );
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
