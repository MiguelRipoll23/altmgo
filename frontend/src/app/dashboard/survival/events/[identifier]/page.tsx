import type { Metadata } from 'next';
import { SurvivalEventPage } from '@/views/SurvivalEventPage';

export const metadata: Metadata = { title: 'Survival event' };

export default function Page() {
  return <SurvivalEventPage />;
}
