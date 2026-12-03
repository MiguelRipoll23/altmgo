import { database } from './database.js';

/** One bot a gameplay-server room holds, and the side it plays on. */
export type GameBotSeat = {
  name: string;
  /** Side as the roster codes it (0 blue, 1 red, 2 orange), or `null` while unplaced. */
  team: number | null;
};

/**
 * The bots seated in one room.
 *
 * The gameplay server writes them to `game_bots` beside the human roster, because
 * a bot is not a character and cannot be a `game_players` row. A database whose
 * schema predates that table answers as a room with no bots rather than as an
 * error, so the page keeps working against a server that has not migrated yet.
 */
export async function listGameBots(gameIdentifier: number): Promise<GameBotSeat[]> {
  try {
    const rows = await database()`
      select bot.name, bot.team
      from game_bots bot
      where bot.game_id = ${gameIdentifier}
      order by bot.name
    `;

    return (rows as { name: string; team: number | null }[]).map((row) => ({
      name: row.name,
      team: row.team,
    }));
  } catch (error) {
    if ((error as { code?: string }).code === '42P01') {
      return [];
    }

    throw error;
  }
}
