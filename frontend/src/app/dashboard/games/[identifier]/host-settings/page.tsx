import type { Metadata } from 'next';
import { GameDetailView } from '@/views/GameDetailPage';

export const metadata: Metadata = { title: 'Game host settings' };

/** A live game's settings view, read in the browser. */
export default async function Page({ params }: { params: Promise<{ identifier: string }> }) {
  const { identifier } = await params;

  return <GameDetailView identifier={identifier} area="settings" />;
}
