import type { Metadata } from 'next';
import { GamesPage } from '@/views/GamesPage';

export const metadata: Metadata = { title: 'Games' };

export default function Page() {
  return <GamesPage />;
}
