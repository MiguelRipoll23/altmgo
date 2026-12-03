import type { Metadata } from 'next';
import { SurvivalTeamsPage } from '@/views/SurvivalTeamsPage';

export const metadata: Metadata = { title: 'Survival teams' };

export default function Page() {
  return <SurvivalTeamsPage />;
}
