import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoadingBlock } from '@/components/DataDisplay';
import { GamesPage } from '@/views/GamesPage';

export const metadata: Metadata = { title: 'Games' };

/** The filters are read from the address, which only the browser has while this is prerendered. */
export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock centered />}>
      <GamesPage />
    </Suspense>
  );
}
