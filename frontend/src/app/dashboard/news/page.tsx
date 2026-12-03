import type { Metadata } from 'next';
import { NewsPage } from '@/views/NewsPage';

export const metadata: Metadata = { title: 'News' };

export default function Page() {
  return <NewsPage />;
}
