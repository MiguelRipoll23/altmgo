import { Hono } from 'hono';
import { streamSSE } from 'hono/streaming';
import {
  issueLiveTicket,
  requireAccount,
  requireLiveTicket,
  type AppBindings,
} from '../authentication.js';
import { isGameplayServer } from '../gameplayServerSettings.js';
import { readGameApiSettings } from '../environment.js';
import { LiveGameHubService } from '../liveGame/liveGameHubService.js';
import { findLiveGame } from '../liveGame/liveGameQueries.js';

const hub = new LiveGameHubService();

/** A quiet stream is written to this often, so no proxy on the way takes it for dead. */
const HeartbeatMilliseconds = 15_000;

/** The live view of a dedicated game. */
export const liveGameRoutes = new Hono<AppBindings>();

/** Gives a signed-in account the ticket it opens one game's stream with. */
liveGameRoutes.post('/games/:identifier/live/ticket', requireAccount, async (context) => {
  const identifier = Number(context.req.param('identifier'));

  if (!Number.isSafeInteger(identifier) || identifier <= 0) {
    return context.json({ error: 'That game identifier is invalid.' }, 400);
  }

  return context.json({ ticket: await issueLiveTicket(context.get('accountIdentifier'), identifier) });
});

/**
 * Streams a dedicated game as it is played.
 *
 * This backend joins the gameplay server over UDP as a spectator, under the encryption
 * a player's client uses, and what it decodes is written here as plain JSON: each message
 * holds the parts of the room that changed and what happened since the last one. The
 * stream is server-sent events, which the proxies in front of this container pass on as
 * they are written.
 */
liveGameRoutes.get('/games/:identifier/live', requireLiveTicket, async (context) => {
  const identifier = Number(context.req.param('identifier'));

  if (!Number.isSafeInteger(identifier) || identifier <= 0) {
    return context.json({ error: 'That game identifier is invalid.' }, 400);
  }

  const game = await findLiveGame(identifier);

  if (game === undefined) {
    return context.json({ error: 'That game is no longer being hosted.' }, 404);
  }

  const { endpoint } = game;

  // Only this game's own servers are sent the proof the connection signs in with.
  if (endpoint === null || !(await isGameplayServer(game.hostName))) {
    return context.json({ error: 'Only games on a dedicated server can be watched.' }, 409);
  }

  const { serviceKey } = readGameApiSettings();

  // Asks a buffering proxy not to hold the stream back.
  context.header('X-Accel-Buffering', 'no');

  return streamSSE(context, async (stream) => {
    let heartbeat: NodeJS.Timeout | undefined;

    await new Promise<void>((resolve) => {
      const leave = hub.join(endpoint, serviceKey, {
        write: async (message) => stream.writeSSE({ data: message }),
        end: resolve,
      });

      heartbeat = setInterval(() => void stream.write(': alive\n\n'), HeartbeatMilliseconds);
      stream.onAbort(() => {
        leave();
        resolve();
      });
    });

    clearInterval(heartbeat);
  });
});
