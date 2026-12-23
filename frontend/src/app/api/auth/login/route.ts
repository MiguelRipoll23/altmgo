import { NextResponse, type NextRequest } from 'next/server';
import { callBackend, refuseCrossSite } from '@/lib/backendProxy';
import {
  RetiredSessionCookieName,
  SessionCookieName,
  SessionCookieOptions,
} from '@/lib/sessionCookie';

/**
 * Signs in, and keeps the token the backend answers with in the session cookie. The page
 * is told that it is signed in and never what with.
 */
export async function POST(request: NextRequest) {
  const refusal = refuseCrossSite(request);
  if (refusal !== undefined) {
    return refusal;
  }

  const body = (await request.json().catch(() => undefined)) as Record<string, unknown> | undefined;

  // The backend would read the address off the connection, and that is this server's. The
  // visitor's is the one their browser looked up, or else the one they reached this site
  // from.
  const address =
    typeof body?.address === 'string'
      ? body.address
      : (request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null);

  const reply = await callBackend('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...body, address }),
  });

  const payload = (await reply.json().catch(() => undefined)) as
    | { token?: string; discoverable?: boolean; error?: string }
    | undefined;

  if (!reply.ok || payload?.token === undefined) {
    return NextResponse.json(
      { error: payload?.error ?? `The server answered ${reply.status}.` },
      { status: reply.ok ? 502 : reply.status },
    );
  }

  const response = NextResponse.json({ discoverable: payload.discoverable === true });
  if (RetiredSessionCookieName !== SessionCookieName) {
    response.cookies.delete(RetiredSessionCookieName);
  }
  response.cookies.set(SessionCookieName, payload.token, SessionCookieOptions);

  return response;
}
