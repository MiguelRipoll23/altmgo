import { database } from './database.js';

/** One member of a room as a game card lists it: a name and a side. */
export type GameMember = {
  name: string;
  /** Side as the roster codes it (0 blue, 1 red, 2 orange), or `null` while unplaced. */
  team: number | null;
  bot: boolean;
  experience: number;
};

/** The room a member list is read for: which room, and whose seat is the host's. */
export type GameMembersRequest = { id: number; hostIdentifier: number; dedicated: boolean };

/**
 * The members of several rooms at once, for the cards of the games list.
 *
 * Two queries for the whole list rather than two per room. A dedicated host sits in
 * its own roster as a player but is the server rather than somebody playing, so it
 * is left out here, as the detail page leaves it out of the teams. Bots come from
 * `game_bots`; a database that predates that table answers with no bots.
 */
export async function listGameMembers(
  games: GameMembersRequest[],
): Promise<Map<number, GameMember[]>> {
  const members = new Map<number, GameMember[]>(games.map((game) => [game.id, []]));

  if (games.length === 0) {
    return members;
  }

  const identifiers = games.map((game) => game.id);
  const hidden = new Set(
    games.filter((game) => game.dedicated).map((game) => `${game.id}:${game.hostIdentifier}`),
  );

  const players = (await database()`
    select player.game_id, player.character_id, player.team, character.name, character.experience
    from game_players player
    join characters character on character.id = player.character_id
    where player.game_id = any(${identifiers})
    order by player.joined_at, character.id
  `) as { game_id: number; character_id: number; team: number; name: string; experience: number }[];

  for (const player of players) {
    if (hidden.has(`${player.game_id}:${player.character_id}`)) {
      continue;
    }

    members.get(player.game_id)?.push({
      name: player.name,
      team: player.team,
      bot: false,
      experience: player.experience,
    });
  }

  for (const bot of await readBots(identifiers)) {
    members.get(bot.game_id)?.push({ name: bot.name, team: bot.team, bot: true, experience: 0 });
  }

  return members;
}

async function readBots(
  identifiers: number[],
): Promise<{ game_id: number; name: string; team: number | null }[]> {
  try {
    return (await database()`
      select bot.game_id, bot.name, bot.team
      from game_bots bot
      where bot.game_id = any(${identifiers})
      order by bot.name
    `) as { game_id: number; name: string; team: number | null }[];
  } catch (error) {
    if ((error as { code?: string }).code === '42P01') {
      return [];
    }

    throw error;
  }
}
