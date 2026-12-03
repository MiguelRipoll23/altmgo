import type { Metadata } from 'next';
import { TournamentEventPage } from '@/views/TournamentEventPage';

export const metadata: Metadata = { title: 'Tournament' };

export default function Page() {
  return <TournamentEventPage area="registrations" />;
}
