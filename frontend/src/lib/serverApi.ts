import { cookies } from 'next/headers';
import { SessionCookieName } from './sessionCookie';

/** The signed-in browser's token, read from its cookie on the server. */
export async function readServerSessionToken(): Promise<string | undefined> {
  const store = await cookies();

  return store.get(SessionCookieName)?.value;
}
