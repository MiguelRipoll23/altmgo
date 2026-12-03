import type { Metadata } from 'next';
import { ClansPage } from '@/views/ClansPage';

export const metadata: Metadata = { title: 'Clans' };

export default function Page() {
  return <ClansPage />;
}
