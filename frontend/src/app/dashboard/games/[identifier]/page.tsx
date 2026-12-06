import type { Metadata } from 'next';
import { GameDetailView } from '@/views/GameDetailPage';
import { readGame } from './readGame';

export const metadata: Metadata = { title: 'Game' };

/**
 * One live game's teams, read and rendered on the server with the reader's
 * session. The view goes on reading it in the browser, so a game that fills up
 * or ends while the page is open updates itself.
 */
export default async function Page({ params }: { params: Promise<{ identifier: string }> }) {
  const { identifier } = await params;
  const { game, error } = await readGame(identifier);

  return (
    <GameDetailView
      identifier={identifier}
      area="teams"
      game={game}
      error={error}
    />
  );
}
