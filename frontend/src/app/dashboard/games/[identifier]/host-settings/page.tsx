import type { Metadata } from 'next';
import { GameDetailView } from '@/views/GameDetailPage';
import { readGame } from '../readGame';

export const metadata: Metadata = { title: 'Game host settings' };

/**
 * A live game's settings as its host has them now. Changing them is the separate
 * edit page a dedicated server links to; this is the read-only view.
 */
export default async function Page({ params }: { params: Promise<{ identifier: string }> }) {
  const { identifier } = await params;
  const { game, error } = await readGame(identifier);

  return (
    <GameDetailView
      identifier={identifier}
      area="settings"
      game={game}
      error={error}
    />
  );
}
