import type { Metadata } from 'next';
import { GlobalSettingsPage } from '@/views/GlobalSettingsPage';

export const metadata: Metadata = { title: 'Global settings' };

export default function Page() {
  return <GlobalSettingsPage />;
}
