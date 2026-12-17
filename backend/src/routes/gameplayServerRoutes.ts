import { Hono, type Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { AppBindings } from '../authentication.js';
import { requireAccount } from '../authentication.js';
import {
  listGameplayServerSettings,
  updateGameplayServerSettings,
  withStatsOffForBots,
  type GameApiReply,
} from '../gameplayServerSettings.js';

export const gameplayServerRoutes = new Hono<AppBindings>();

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

/** Answers with the game API's reply, or a readable error when it refused. */
function relay(context: Context<AppBindings>, reply: GameApiReply) {
  if (reply.status >= 200 && reply.status < 300) {
    return context.json(reply.body ?? {});
  }

  const message =
    reply.status === 404
      ? 'That dedicated server has not started yet.'
      : reply.status === 401 || reply.status === 503
        ? 'The game server does not accept changes from this site right now.'
        : (readGameApiError(reply.body) ?? 'The game server refused the change.');

  return context.json({ error: message }, (reply.status >= 400 ? reply.status : 502) as ContentfulStatusCode);
}

/**
 * The dedicated servers and their game settings. Any signed-in player may read
 * and change them.
 */
gameplayServerRoutes.get('/gameplay-servers', requireAccount, async (context) => {
  return relay(context, await listGameplayServerSettings());
});

/**
 * Changes one dedicated server's game settings. The server restarts a few seconds
 * later to apply them, and every lobby is told so first.
 */
gameplayServerRoutes.put('/gameplay-servers/:characterName/settings', requireAccount, async (context) => {
  const body = (await context.req.json().catch(() => undefined)) as { overrides?: unknown } | undefined;
  const overrides = body?.overrides;

  if (typeof overrides !== 'object' || overrides === null || Array.isArray(overrides)) {
    return context.json({ error: 'Send the settings to change as an object.' }, 400);
  }

  const reply = await updateGameplayServerSettings(
    context.req.param('characterName'),
    context.get('accountIdentifier'),
    withStatsOffForBots(overrides as Record<string, unknown>),
  );

  return relay(context, reply);
});
