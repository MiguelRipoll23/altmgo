import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ApiError, apiRequest } from '../api';
import { SessionCookieName } from './sessionCookie';

/** The signed-in browser's token, read from its cookie on the server. */
export async function readServerSessionToken(): Promise<string | undefined> {
  const store = await cookies();

  return store.get(SessionCookieName)?.value;
}

/** What a server read answered: the body, or the line to show in its place. */
export type ServerResult<T> = { data: T; error: null } | { data: null; error: string; status: number };

/**
 * Reads a backend path on the server, as the signed-in browser.
 *
 * A refused token is a session that has ended, so it is sent to sign out rather
 * than drawn as an error on the page: the cookie is cleared there, and the reader
 * lands back at the front door.
 */
export async function serverRead<T>(path: string): Promise<ServerResult<T>> {
  const token = await readServerSessionToken();

  if (token === undefined) {
    redirect('/');
  }

  try {
    return { data: await apiRequest<T>(path, { token }), error: null };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirect('/signout');
    }

    return {
      data: null,
      error: error instanceof ApiError ? error.message : 'Something went wrong. Please try again.',
      status: error instanceof ApiError ? error.status : 0,
    };
  }
}
