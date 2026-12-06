import { serverRead } from '@/lib/serverApi';
import type { GameDetails } from '@/views/GameDetailPage';

/**
 * The first paint of a game, read on the server for whichever of its views is
 * being opened.
 *
 * All three view pages need the same answer, and a game that has ended is not an
 * error: it is a room nobody can join any more, and the view says so in its own
 * words. Any other failed read keeps its message so the page can show it beside
 * the last known state.
 */
export async function readGame(identifier: string): Promise<{
  game: GameDetails | null;
  error: string | null;
}> {
  const result = await serverRead<{ game: GameDetails }>(
    `/api/games/${encodeURIComponent(identifier)}`,
  );

  return {
    game: result.data?.game ?? null,
    error: result.error !== null && result.status !== 404 ? result.error : null,
  };
}
