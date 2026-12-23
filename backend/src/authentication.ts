import { createHash } from 'node:crypto';
import { sign, verify } from 'hono/jwt';
import type { Context, MiddlewareHandler } from 'hono';
import { readEnvironment } from './environment.js';

/** Variables a request carries once it has been authenticated. */
export type AppBindings = {
  Variables: {
    accountIdentifier: number;
    accountName: string;
  };
};

/** Days a session token stays valid. */
const SessionDays = 7;

/**
 * The one algorithm a token may be signed with. It is named on both sides
 * deliberately: a verifier that trusts the token to say how it was signed is the
 * algorithm-confusion hole, and the game server's own handler names it too.
 */
const SessionAlgorithm = 'HS256';

/**
 * Hashes a password the way the game client does, so an account registered here
 * signs in in game and an account made in game signs in here. The client sends
 * the digest rather than the password, so the digest is what the row holds and
 * the comparison never has the clear text to make.
 */
export function hashPassword(password: string): string {
  return createHash('md5').update(password, 'utf8').digest('hex');
}

/**
 * Issues the bearer token a signed-in browser sends back. It is signed with a
 * secret only this deployment holds, which is what lets a token be checked
 * without a session table, and is also why the secret must not be published.
 * Nothing outside this app verifies these tokens.
 */
export function issueSessionToken(accountIdentifier: number, accountName: string): Promise<string> {
  const expiresAt = Math.floor(Date.now() / 1000) + SessionDays * 24 * 60 * 60;

  return sign(
    { sub: String(accountIdentifier), name: accountName, exp: expiresAt },
    readEnvironment().jwtSecret,
    SessionAlgorithm,
  );
}

/** Seconds a live ticket is good for: long enough to open a stream with, and no longer. */
const LiveTicketSeconds = 60;

/** What a live ticket is for, which is what keeps it from being taken for a session. */
const LiveTicketUse = 'live';

/**
 * Issues the ticket a browser opens one game's live stream with.
 *
 * The site keeps the session token out of the page's reach, and a stream runs straight
 * from this backend to the page, so the page is given something that opens that one
 * stream for a minute and nothing else.
 */
export function issueLiveTicket(accountIdentifier: number, gameIdentifier: number): Promise<string> {
  const expiresAt = Math.floor(Date.now() / 1000) + LiveTicketSeconds;

  return sign(
    { sub: String(accountIdentifier), use: LiveTicketUse, game: gameIdentifier, exp: expiresAt },
    readEnvironment().jwtSecret,
    SessionAlgorithm,
  );
}

/** Reads the bearer token off a request. */
function readBearerToken(context: Context): string | undefined {
  const header = context.req.header('authorization');

  return header?.toLowerCase().startsWith('bearer ') ? header.slice('bearer '.length).trim() : undefined;
}

/** Rejects a stream request that carries no ticket for the game it names. */
export const requireLiveTicket: MiddlewareHandler<AppBindings> = async (context, next) => {
  const token = readBearerToken(context);

  try {
    const payload = await verify(token ?? '', readEnvironment().jwtSecret, SessionAlgorithm);

    if (payload.use !== LiveTicketUse || payload.game !== Number(context.req.param('identifier'))) {
      return context.json({ error: 'That ticket is not for this game.' }, 403);
    }
  } catch {
    return context.json({ error: 'The live view has to be opened from the game page.' }, 401);
  }

  await next();
};

/** Rejects a request that carries no valid token, and records who sent it. */
export const requireAccount: MiddlewareHandler<AppBindings> = async (context, next) => {
  const token = readBearerToken(context);

  if (!token) {
    return context.json({ error: 'Sign in to continue.' }, 401);
  }

  try {
    const payload = await verify(token, readEnvironment().jwtSecret, SessionAlgorithm);
    const identifier = Number(payload.sub);

    if (payload.use !== undefined || !Number.isInteger(identifier) || identifier <= 0) {
      return context.json({ error: 'Sign in to continue.' }, 401);
    }

    context.set('accountIdentifier', identifier);
    context.set('accountName', typeof payload.name === 'string' ? payload.name : '');
  } catch {
    return context.json({ error: 'Your session has expired. Sign in again.' }, 401);
  }

  await next();
};
