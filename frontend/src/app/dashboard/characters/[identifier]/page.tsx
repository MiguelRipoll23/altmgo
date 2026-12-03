import type { Metadata } from 'next';
import type { StatLine } from '@/components/profile/StatsPager';
import { serverRead } from '@/lib/serverApi';
import {
  CharacterDetailView,
  type OwnedCharacter,
  type RecentRound,
} from '@/views/CharacterDetailPage';

export const metadata: Metadata = { title: 'Personal Stats' };

/**
 * One of the reader's characters and its battle record, both read on the server
 * with the reader's session, so the screen arrives whole.
 */
export default async function Page({ params }: { params: Promise<{ identifier: string }> }) {
  const { identifier } = await params;
  const path = `/api/account/characters/${encodeURIComponent(identifier)}`;

  const [character, stats] = await Promise.all([
    serverRead<{ character: OwnedCharacter }>(path),
    serverRead<{ stats: StatLine[]; recentRounds: RecentRound[] }>(`${path}/stats`),
  ]);

  return (
    <CharacterDetailView
      character={character.data?.character ?? null}
      stats={stats.data?.stats ?? []}
      recentRounds={stats.data?.recentRounds ?? []}
      error={character.error ?? stats.error}
    />
  );
}
