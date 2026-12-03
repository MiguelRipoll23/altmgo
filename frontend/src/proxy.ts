import { NextResponse, type NextRequest } from 'next/server';
import { SessionCookieName } from './lib/sessionCookie';

/**
 * Sends a browser with no session from a dashboard page to the front door, and
 * remembers where it was going so signing in returns it there.
 *
 * This is the optimistic check only: whether the token is still good is the
 * backend's to say, and a refused token is caught where the page is rendered.
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has(SessionCookieName)) {
    return NextResponse.next();
  }

  const destination = new URL('/', request.url);
  destination.searchParams.set('from', request.nextUrl.pathname);

  return NextResponse.redirect(destination);
}

export const config = {
  matcher: '/dashboard/:path*',
};
