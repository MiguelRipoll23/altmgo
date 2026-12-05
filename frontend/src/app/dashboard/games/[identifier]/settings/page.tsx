import type { Metadata } from 'next';
import { GameSettingsPage } from '@/views/GameSettingsPage';

export const metadata: Metadata = { title: 'Game settings' };

/** The edit page of a dedicated game's settings. */
export default async function Page({ params }: { params: Promise<{ identifier: string }> }) {
  const { identifier } = await params;

  return <GameSettingsPage identifier={identifier} />;
}
