import type { Metadata } from 'next';
import { SurvivalPage } from '@/views/SurvivalPage';

export const metadata: Metadata = { title: 'Survival' };

export default function Page() {
  return <SurvivalPage area="teams" />;
}
