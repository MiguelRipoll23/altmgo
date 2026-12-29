import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { readGameApiSettings } from './environment.js';

/** What the game API answered, passed through to the browser as it came. */
export type GameApiReply = {
  readonly status: number;
  readonly body: unknown;
};

/**
 * Calls one of the game API's `/web` routes with the shared key.
 *
 * The game API cannot read this site's session tokens, so this backend is what
 * vouches for the player: a route checks the session first and names the
 * account in the body it sends here.
 */
export async function callGameApi(path: string, init: RequestInit = {}): Promise<GameApiReply> {
  const { url, serviceKey } = readGameApiSettings();
  const response = await fetch(`${url}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'X-Service-Key': serviceKey,
      ...init.headers,
    },
    signal: AbortSignal.timeout(10_000),
  });

  const text = await response.text();
  let body: unknown = undefined;
  try {
    body = text ? JSON.parse(text) : undefined;
  } catch {
    body = undefined;
  }

  return { status: response.status, body };
}

/** The game API's error envelope, read down to its message. */
function readGameApiError(body: unknown): string | undefined {
  if (typeof body !== 'object' || body === null) {
    return undefined;
  }

  const error = (body as { error?: unknown }).error;
  if (typeof error === 'object' && error !== null && typeof (error as { message?: unknown }).message === 'string') {
    return (error as { message: string }).message;
  }

  return typeof error === 'string' ? error : undefined;
}

/**
 * Answers with the game API's reply, or a readable error when it refused.
 *
 * A refusal of this backend's own key is answered as a 502: a 401 would tell the
 * browser that the player's session has ended.
 */
export function relayGameApiReply(context: Context, reply: GameApiReply, notFoundMessage: string) {
  if (reply.status >= 200 && reply.status < 300) {
    return context.json(reply.body ?? {});
  }

  const message =
    reply.status === 404
      ? notFoundMessage
      : reply.status === 401 || reply.status === 503
        ? 'The game server does not accept changes from this site right now.'
        : (readGameApiError(reply.body) ?? 'The game server refused the change.');
  const status = reply.status < 400 || reply.status === 401 ? 502 : reply.status;

  return context.json({ error: message }, status as ContentfulStatusCode);
}
