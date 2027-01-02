import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { readServerSessionToken } from '@/lib/serverApi';
import { HomePage } from '@/views/HomePage';

const productionTurnstileSiteKey = '0x4AAAAAAHOCVUc5mvYBILgg';

/**
 * The front door, for a visitor who is not signed in. One who is gets the overview in its
 * place, before anything of this page is sent.
 */
export default async function Page() {
  if ((await readServerSessionToken()) !== undefined) {
    redirect('/dashboard');
  }

  const host = (await headers()).get('host');
  const turnstileSiteKey = process.env.TURNSTILE_SITE_KEY?.trim() ||
    (host === 'altmgo.vercel.app' ? productionTurnstileSiteKey : undefined);

  return (
    <Suspense>
      <HomePage turnstileSiteKey={turnstileSiteKey} />
    </Suspense>
  );
}
