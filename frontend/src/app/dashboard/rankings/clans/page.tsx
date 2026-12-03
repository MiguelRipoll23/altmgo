import type { Metadata } from 'next';
import { RankingsClansPage } from '@/views/RankingsClansPage';

export const metadata: Metadata = { title: 'Clan rankings' };

export default function Page() {
  return <RankingsClansPage />;
}
