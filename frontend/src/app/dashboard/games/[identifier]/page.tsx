import type { Metadata } from 'next';
import { serverRead } from '@/lib/serverApi';
import { GameDetailView, type GameDetails } from '@/views/GameDetailPage';

export const metadata: Metadata = { title: 'Game' };

/**
 * One live game, read and rendered on the server with the reader's session. The
 * view goes on reading it in the browser, so a game that fills up or ends while
 * the page is open updates itself.
 */
export default async function Page({ params }: { params: Promise<{ identifier: string }> }) {
  const { identifier } = await params;
  const result = await serverRead<{ game: GameDetails }>(
    `/api/games/${encodeURIComponent(identifier)}`,
  );

  return (
    <GameDetailView
      identifier={identifier}
      game={result.data?.game ?? null}
      error={result.error !== null && result.status !== 404 ? result.error : null}
    />
  );
}
