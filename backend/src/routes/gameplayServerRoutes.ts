import { Hono } from 'hono';
import type { AppBindings } from '../authentication.js';
import { requireAccount } from '../authentication.js';
import { relayGameApiReply } from '../gameApi.js';
import {
  listGameplayServerSettings,
  updateGameplayServerSettings,
  withStatsOffForBots,
} from '../gameplayServerSettings.js';

export const gameplayServerRoutes = new Hono<AppBindings>();

const NotStartedMessage = 'That dedicated server has not started yet.';

/**
 * The dedicated servers and their game settings. Any signed-in player may read
 * and change them.
 */
gameplayServerRoutes.get('/gameplay-servers', requireAccount, async (context) => {
  return relayGameApiReply(context, await listGameplayServerSettings(), NotStartedMessage);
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

  return relayGameApiReply(context, reply, NotStartedMessage);
});
