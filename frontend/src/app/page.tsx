import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { readServerSessionToken } from '@/lib/serverApi';
import { HomePage } from '@/views/HomePage';

/**
 * The front door, for a visitor who is not signed in. One who is gets the overview in its
 * place, before anything of this page is sent.
 */
export default async function Page() {
  if ((await readServerSessionToken()) !== undefined) {
    redirect('/dashboard');
  }

  return (
    <Suspense>
      <HomePage />
    </Suspense>
  );
}
