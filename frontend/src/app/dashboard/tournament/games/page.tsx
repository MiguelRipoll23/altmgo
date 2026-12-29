import type { Metadata } from 'next';
import { TournamentPage } from '@/views/TournamentPage';

export const metadata: Metadata = { title: 'Tournament games' };

export default function Page() {
  return <TournamentPage area="games" />;
}
