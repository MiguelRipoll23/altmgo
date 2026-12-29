import { callGameApi, type GameApiReply } from './gameApi.js';

/** One setting the game API lets the web change. */
export type GameplayServerSettingDescription = {
  readonly name: string;
  readonly kind: 'text' | 'number' | 'flag';
  readonly minimum: number | null;
  readonly maximum: number | null;
};

/** One dedicated server's settings. */
export type GameplayServerSettings = {
  readonly characterName: string;
  readonly roomName: string;
  readonly defaults: Record<string, unknown>;
  readonly overrides: Record<string, unknown>;
  readonly revision: number;
  readonly updatedByAccountIdentifier: number | null;
  readonly updatedAt: string | null;
};

/** The game API's answer to a list request. */
export type GameplayServerSettingsList = {
  readonly settings: GameplayServerSettingDescription[];
  readonly servers: GameplayServerSettings[];
};

/**
 * A room with bots records no stats, as on the reference server: bots would hand out
 * kills and experience nobody earned against a player. A change that turns bots on
 * turns the room's stats off with it, whatever else it says.
 */
export function withStatsOffForBots(overrides: Record<string, unknown>): Record<string, unknown> {
  return overrides.botsEnabled === true ? { ...overrides, recordStats: false } : overrides;
}

/** Lists the dedicated servers and the settings the web may change. */
export function listGameplayServerSettings(): Promise<GameApiReply> {
  return callGameApi('/web/gameplay-servers/');
}

/**
 * Saves a player's change to a dedicated server's settings. The game API sends
 * the restart notice and restarts the server.
 */
export function updateGameplayServerSettings(
  characterName: string,
  accountIdentifier: number,
  overrides: Record<string, unknown>,
): Promise<GameApiReply> {
  return callGameApi(`/web/gameplay-servers/${encodeURIComponent(characterName)}/settings`, {
    method: 'PUT',
    body: JSON.stringify({ accountIdentifier, overrides }),
  });
}
