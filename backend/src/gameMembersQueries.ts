import { database } from './database.js';
import { sideOf } from './gameBotsQueries.js';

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
 * is left out here, as the detail page leaves it out of the teams. Bots are
 * `game_players` rows marked `is_bot`, each playing as its own `BOT-NN` character.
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
    select player.game_id, player.character_id, player.team, player.is_bot, character.name, character.experience
    from game_players player
    join characters character on character.id = player.character_id
    where player.game_id = any(${identifiers})
    order by player.joined_at, character.id
  `) as {
    game_id: number;
    character_id: number;
    team: number;
    is_bot: boolean;
    name: string;
    experience: number;
  }[];

  for (const player of players) {
    if (hidden.has(`${player.game_id}:${player.character_id}`)) {
      continue;
    }

    members.get(player.game_id)?.push({
      name: player.name,
      team: player.is_bot ? sideOf(player.team) : player.team,
      bot: player.is_bot,
      // A bot is a character like any other, so its level is read from the same
      // column a player's is: the card lists it as a player, level and all.
      experience: player.experience,
    });
  }

  return members;
}
