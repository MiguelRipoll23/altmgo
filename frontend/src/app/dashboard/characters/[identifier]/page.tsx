import type { Metadata } from 'next';
import { CharacterDetailPage } from '@/views/CharacterDetailPage';

export const metadata: Metadata = { title: 'Personal Stats' };

/** One of the reader's characters and its battle record, read in the browser. */
export default async function Page({ params }: { params: Promise<{ identifier: string }> }) {
  const { identifier } = await params;

  return <CharacterDetailPage identifier={identifier} />;
}
