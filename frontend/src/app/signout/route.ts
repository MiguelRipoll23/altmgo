import { NextResponse, type NextRequest } from 'next/server';
import { SessionCookieName } from '@/lib/sessionCookie';

/**
 * Ends a session the backend has stopped accepting. A server render that is
 * refused its token comes here, because a page cannot clear a cookie and the
 * browser would otherwise be sent round in a circle by the token it still holds.
 */
export function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL('/', request.url));
  response.cookies.delete(SessionCookieName);

  return response;
}
