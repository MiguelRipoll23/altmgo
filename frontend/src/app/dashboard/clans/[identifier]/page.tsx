import type { Metadata } from 'next';
import { ClanDetailPage } from '@/views/ClanDetailPage';

export const metadata: Metadata = { title: 'Clan' };

export default function Page() {
  return <ClanDetailPage />;
}
