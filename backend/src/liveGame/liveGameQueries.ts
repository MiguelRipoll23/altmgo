import { database } from '../database.js';
import type { GameplayEndpoint } from './spectatorConnectionService.js';

/** A game as the live view needs it: who hosts it, and where that host listens. */
export type LiveGameAddress = { hostName: string; endpoint: GameplayEndpoint | null };

/** What the game's records do not say about a character, which only the database holds. */
export type CharacterProfile = { experience: number; clan: { id: number; name: string; hasEmblem: boolean } | null };

/** Addresses a server stores when it has none to give. */
const NoAddress = new Set(['', '0.0.0.0']);

/**
 * Finds a game and the endpoint its host registered.
 *
 * The private address comes first because this backend runs on the same network as the
 * gameplay servers, where the public one may lead out through the router and not back.
 * `GAMEPLAY_SERVER_HOST` replaces both, for a backend that reaches them another way.
 */
export async function findLiveGame(gameId: number): Promise<LiveGameAddress | undefined> {
  const rows = (await database()`
    select
      host.name as host_name,
      connection.public_ip,
      connection.public_port,
      connection.private_ip,
      connection.private_port
    from games game
    join characters host on host.id = game.host_id
    left join character_connections connection on connection.character_id = game.host_id
    where game.id = ${gameId}
    limit 1
  `) as {
    host_name: string;
    public_ip: string | null;
    public_port: number | null;
    private_ip: string | null;
    private_port: number | null;
  }[];
  const row = rows[0];

  if (row === undefined) {
    return undefined;
  }

  const candidates: GameplayEndpoint[] = [
    { host: row.private_ip ?? '', port: row.private_port ?? 0 },
    { host: row.public_ip ?? '', port: row.public_port ?? 0 },
  ];
  const registered = candidates.find(({ host, port }) => !NoAddress.has(host) && port > 0);
  const override = process.env.GAMEPLAY_SERVER_HOST?.trim();

  return {
    hostName: row.host_name,
    endpoint:
      registered === undefined ? null : { host: override || registered.host, port: registered.port },
  };
}

/**
 * Levels and clans of the characters named, by name.
 *
 * Names are unique and the only thing a bot's entry has in common with its character:
 * the identifier in it is made up from the slot, for the client's sake.
 */
export async function readCharacterProfiles(names: string[]): Promise<Map<string, CharacterProfile>> {
  if (names.length === 0) {
    return new Map();
  }

  const rows = (await database()`
    select
      character.name,
      character.experience,
      clan.id as clan_id,
      clan.name as clan_name,
      (clan.emblem is not null) as clan_has_emblem
    from characters character
    left join clans_members membership on membership.character_id = character.id
    left join clans clan on clan.id = membership.clan_id
    where character.name = any(${names})
  `) as {
    name: string;
    experience: number;
    clan_id: number | null;
    clan_name: string | null;
    clan_has_emblem: boolean | null;
  }[];

  return new Map(
    rows.map((row) => [
      row.name,
      {
        experience: row.experience,
        clan:
          row.clan_id === null || row.clan_name === null
            ? null
            : { id: row.clan_id, name: row.clan_name, hasEmblem: row.clan_has_emblem === true },
      },
    ]),
  );
}
