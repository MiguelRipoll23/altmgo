import { database } from './database.js';

/** One bot a gameplay-server room holds, and the side it plays on. */
export type GameBotSeat = {
  name: string;
  /** Side as the roster codes it (0 blue, 1 red, 2 orange), or `null` while unplaced. */
  team: number | null;
  /** The experience of the `BOT-NN` character the seat plays, as any player's is. */
  experience: number;
};

/**
 * The bots seated in one room.
 *
 * A bot plays as a real character (`BOT-01` to `BOT-16`), so the gameplay server
 * seats it in `game_players` like anyone else, marked `is_bot`. Its character row
 * carries the experience the client derives a level from, which the page shows the
 * same way it shows a player's: a bot is a member of the room, not a piece of the
 * room's machinery. A database whose schema predates the column answers as a room
 * with no bots rather than as an error, so the page keeps working against a server
 * that has not migrated yet.
 */
export async function listGameBots(gameIdentifier: number): Promise<GameBotSeat[]> {
  try {
    const rows = await database()`
      select character.name, player.team, character.experience
      from game_players player
      join characters character on character.id = player.character_id
      where player.game_id = ${gameIdentifier} and player.is_bot
      order by character.name
    `;

    return (rows as { name: string; team: number; experience: number }[]).map((row) => ({
      name: row.name,
      team: sideOf(row.team),
      experience: row.experience,
    }));
  } catch (error) {
    if ((error as { code?: string }).code === '42703') {
      return [];
    }

    throw error;
  }
}

/** The client's own "no side" value, which a bot on no side is stored with. */
const NoSide = 0xfe;

/** A stored team value as a side, or `null` for a bot on no side. */
export function sideOf(team: number): number | null {
  return team === NoSide ? null : team;
}
