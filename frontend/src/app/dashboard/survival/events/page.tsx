import type { Metadata } from 'next';
import { SurvivalEventsPage } from '@/views/SurvivalEventsPage';

export const metadata: Metadata = { title: 'Survival events' };

export default function Page() {
  return <SurvivalEventsPage />;
}
