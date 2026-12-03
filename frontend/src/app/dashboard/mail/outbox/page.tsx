import type { Metadata } from 'next';
import { MailOutboxPage } from '@/views/MailOutboxPage';

export const metadata: Metadata = { title: 'Outbox' };

export default function Page() {
  return <MailOutboxPage />;
}
