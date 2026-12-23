import { NextResponse, type NextRequest } from 'next/server';
import {
  RetiredSessionCookieName,
  SessionCookieName,
  SessionCookieOptions,
} from '@/lib/sessionCookie';

/**
 * Ends a session: the reader's own sign-out, and one the backend has stopped accepting.
 * Only this server can clear the cookie, and a page that is refused its token would
 * otherwise be sent round in a circle by the one the browser still holds.
 */
export function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL('/', request.url));
  response.headers.set('Cache-Control', 'no-store');
  if (RetiredSessionCookieName !== SessionCookieName) {
    response.cookies.delete(RetiredSessionCookieName);
  }
  response.cookies.set(SessionCookieName, '', { ...SessionCookieOptions, maxAge: 0 });

  return response;
}
