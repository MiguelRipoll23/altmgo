import { Hono } from 'hono';
import type { AppBindings } from '../authentication.js';
import { requireAccount } from '../authentication.js';
import { relayGameApiReply } from '../gameApi.js';
import { listGlobalSettings, readGlobalSettingsChange, updateGlobalSettings } from '../globalSettings.js';
import { requireStaff } from '../staff.js';

/** The routes of the admin pages. Every one is for staff only. */
export const adminRoutes = new Hono<AppBindings>();

const NotOfferedMessage = 'The game server does not offer global settings yet.';

/** The settings of the whole game, as they stand. */
adminRoutes.get('/admin/global-settings', requireAccount, requireStaff, async (context) => {
  return relayGameApiReply(context, await listGlobalSettings(), NotOfferedMessage);
});

/** Changes some of them. A player gets the change the next time they enter a lobby. */
adminRoutes.put('/admin/global-settings', requireAccount, requireStaff, async (context) => {
  const body = (await context.req.json().catch(() => undefined)) as { settings?: unknown } | undefined;
  const settings = readGlobalSettingsChange(body?.settings);

  if (settings === undefined) {
    return context.json({ error: 'Send the settings to change, each on or off.' }, 400);
  }

  return relayGameApiReply(
    context,
    await updateGlobalSettings(context.get('accountIdentifier'), settings),
    NotOfferedMessage,
  );
});
