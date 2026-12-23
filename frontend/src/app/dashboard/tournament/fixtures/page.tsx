import type { Metadata } from 'next';
import { TournamentPage } from '@/views/TournamentPage';

export const metadata: Metadata = { title: 'Tournament' };

export default function Page() {
  return <TournamentPage area="fixtures" />;
}
