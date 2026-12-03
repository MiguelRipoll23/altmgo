import type { Metadata } from 'next';
import { RankingsPlayersPage } from '@/views/RankingsPlayersPage';

export const metadata: Metadata = { title: 'Player rankings' };

export default function Page() {
  return <RankingsPlayersPage />;
}
