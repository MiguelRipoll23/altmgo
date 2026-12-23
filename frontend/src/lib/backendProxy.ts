import { NextResponse, type NextRequest } from 'next/server';
import { serverBackendUrl } from './backendUrl';
import { SessionCookieName } from './sessionCookie';

/**
 * Refuses a write another site had the browser send. The session travels in a cookie, so
 * the browser would attach it to that request as well.
 */
export function refuseCrossSite(request: NextRequest): NextResponse | undefined {
  const site = request.headers.get('sec-fetch-site');

  return request.method === 'GET' || site === null || site === 'same-origin'
    ? undefined
    : NextResponse.json({ error: 'That request did not come from this site.' }, { status: 403 });
}

/** Sends a request to the backend, or answers for a backend that cannot be reached. */
export async function callBackend(path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(`${serverBackendUrl}${path}`, { ...init, cache: 'no-store', redirect: 'manual' });
  } catch {
    return NextResponse.json({ error: 'Could not reach the server. Is it running?' }, { status: 502 });
  }
}

/** Passes a browser's request on to the backend as the account its session cookie names. */
export async function forwardToBackend(request: NextRequest): Promise<Response> {
  const refusal = refuseCrossSite(request);
  if (refusal !== undefined) {
    return refusal;
  }

  const headers = new Headers({ Accept: request.headers.get('accept') ?? 'application/json' });
  const contentType = request.headers.get('content-type');
  if (contentType !== null) {
    headers.set('Content-Type', contentType);
  }

  const token = request.cookies.get(SessionCookieName)?.value;
  if (token !== undefined) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const reply = await callBackend(`${request.nextUrl.pathname}${request.nextUrl.search}`, {
    method: request.method,
    headers,
    body: request.method === 'GET' ? undefined : await request.arrayBuffer(),
  });

  return new Response(reply.body, {
    status: reply.status,
    headers: {
      'Content-Type': reply.headers.get('content-type') ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    },
  });
}
