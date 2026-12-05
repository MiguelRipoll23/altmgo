import type { Metadata } from 'next';
import { DedicatedServersPage } from '@/views/DedicatedServersPage';

export const metadata: Metadata = { title: 'Dedicated servers' };

export default function Page() {
  return <DedicatedServersPage />;
}
