import { callGameApi, type GameApiReply } from './gameApi.js';

/** Lists the settings of the whole game. */
export function listGlobalSettings(): Promise<GameApiReply> {
  return callGameApi('/web/global-settings');
}

/** Saves a staff member's change; the settings it leaves out stay as they are. */
export function updateGlobalSettings(
  accountIdentifier: number,
  settings: Record<string, boolean>,
): Promise<GameApiReply> {
  return callGameApi('/web/global-settings', {
    method: 'PUT',
    body: JSON.stringify({ accountIdentifier, settings }),
  });
}

/** Reads a change out of a body, or nothing when it is not an object of on and off values. */
export function readGlobalSettingsChange(value: unknown): Record<string, boolean> | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return undefined;
  }

  const entries = Object.entries(value);

  return entries.length > 0 && entries.every(([, enabled]) => typeof enabled === 'boolean')
    ? (value as Record<string, boolean>)
    : undefined;
}
