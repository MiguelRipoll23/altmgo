import type { Metadata } from 'next';
import { LiveGamePage } from '@/views/LiveGamePage';

export const metadata: Metadata = { title: 'Live view' };

/** A dedicated game, watched as it is played. */
export default async function Page({ params }: { params: Promise<{ identifier: string }> }) {
  const { identifier } = await params;

  return <LiveGamePage identifier={identifier} />;
}
