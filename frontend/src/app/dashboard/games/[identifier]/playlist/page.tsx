import type { Metadata } from 'next';
import { GameDetailView } from '@/views/GameDetailPage';
import { readGame } from '../readGame';

export const metadata: Metadata = { title: 'Game playlist' };

/** A live game's playlist: every round in its rotation and which one is playing. */
export default async function Page({ params }: { params: Promise<{ identifier: string }> }) {
  const { identifier } = await params;
  const { game, error } = await readGame(identifier);

  return (
    <GameDetailView
      identifier={identifier}
      area="playlist"
      game={game}
      error={error}
    />
  );
}
