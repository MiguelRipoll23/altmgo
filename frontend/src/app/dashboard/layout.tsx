import type { ReactNode } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { serverRead } from '@/lib/serverApi';

/**
 * The frame of every signed-in page, rendered on the server.
 *
 * The account is read here once, with the browser's session cookie, so the name
 * bar arrives filled in rather than popping in after the page loads. A session
 * the backend refuses is sent to sign out by `serverRead`; a backend that cannot
 * be reached still draws the frame, and each page says what it could not read.
 */
export default async function Layout({ children }: { children: ReactNode }) {
  const result = await serverRead<{ account: { id: number; displayName: string } }>(
    '/api/account',
  );

  return (
    <DashboardLayout accountName={result.data?.account.displayName ?? null}>
      {children}
    </DashboardLayout>
  );
}
