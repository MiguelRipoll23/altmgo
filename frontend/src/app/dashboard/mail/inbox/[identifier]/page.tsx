import type { Metadata } from 'next';
import { MailDetailPage } from '@/views/MailDetailPage';

export const metadata: Metadata = { title: 'Mail' };

export default function Page() {
  return <MailDetailPage />;
}
