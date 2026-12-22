import { readGameApiSettings } from './environment.js';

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
async function callGameApi(path: string, init: RequestInit = {}): Promise<GameApiReply> {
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
 * Whether a character is one of this game's own dedicated servers, rather than a
 * player whose console is hosting with the dedicated setting on.
 */
export async function isGameplayServer(characterName: string): Promise<boolean> {
  const { status, body } = await listGameplayServerSettings();

  if (status !== 200) {
    throw new Error(`The game server answered ${status} for its dedicated servers.`);
  }

  return (body as GameplayServerSettingsList).servers.some((server) => server.characterName === characterName);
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
