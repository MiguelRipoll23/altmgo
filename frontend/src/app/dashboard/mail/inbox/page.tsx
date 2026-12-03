import type { Metadata } from 'next';
import { MailInboxPage } from '@/views/MailInboxPage';

export const metadata: Metadata = { title: 'Inbox' };

export default function Page() {
  return <MailInboxPage />;
}
