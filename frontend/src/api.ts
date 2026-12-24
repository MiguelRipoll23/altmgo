import { publicBackendUrl } from './lib/backendUrl';
import { readSessionToken } from './lib/sessionCookie';

/**
 * Where a call is sent: the backend itself, directly from the browser. The session
 * travels in the Authorization header the token in the cookie names.
 */
const apiBaseUrl = publicBackendUrl;

/**
 * Asks the backend's `/health` endpoint whether it is reachable.
 *
 * The backend lives on the tailnet, so a browser that has not joined it cannot
 * open the API at all. This is the one call that answers that question without
 * needing a session, and it is deliberately short-lived: a visitor should be
 * told to connect rather than watch a spinner for a minute.
 */
export async function isBackendReachable(): Promise<boolean> {
  try {
    const response = await fetch(`${publicBackendUrl}/health`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(2000),
    });

    if (!response.ok) {
      return false;
    }

    const payload = (await response.json().catch(() => undefined)) as
      | { status?: string }
      | undefined;
    return payload?.status === 'ok';
  } catch {
    return false;
  }
}

/** A refusal the backend named, carrying the status it was answered with. */
export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/** The line to show for anything a request threw. */
export function describeError(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Something went wrong. Please try again.';
}

/** Options a request can carry. */
export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  /** The session token, when a caller has one other than the browser's cookie. */
  token?: string;
};

/**
 * Calls the backend and returns the body it answered with. A refusal is raised
 * as an {@link ApiError} carrying the message the backend wrote, because those
 * messages are written for the player and are the whole error story the pages
 * have to tell.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const token = options.token ?? readSessionToken();
  if (token !== undefined) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      cache: 'no-store',
    });
  } catch {
    throw new ApiError('Could not reach the server. Is it running?', 0);
  }

  // A backend that answers with HTML is a wrong origin or a stopped API, not a
  // body this page can use, so it is refused before the JSON parse.
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new ApiError(
      'The server answered something that is not JSON. Check that the site is pointed at the backend.',
      response.status,
    );
  }

  const payload = (await response.json().catch(() => undefined)) as { error?: string } | undefined;

  if (!response.ok) {
    throw new ApiError(payload?.error ?? `The server answered ${response.status}.`, response.status);
  }

  return payload as T;
}

/**
 * Calls the backend and returns the body as it arrived, for a response that is not
 * JSON.
 *
 * The companion to {@link apiRequest} for the one thing the API serves as an image
 * rather than as data. A 32x32 PNG is a few hundred bytes, which is nothing to hold
 * in memory, and reading it by hand lets a page keep its placeholder when it fails.
 *
 * A refusal is still answered as JSON by every route, including this one, so the
 * reason is read out of it the same way rather than reported as a bare status.
 */
export async function apiBlob(path: string): Promise<Blob> {
  const token = readSessionToken();
  const headers: Record<string, string> =
    token === undefined ? {} : { Authorization: `Bearer ${token}` };

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, { headers, cache: 'no-store' });
  } catch {
    throw new ApiError('Could not reach the server. Is it running?', 0);
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => undefined)) as { error?: string } | undefined;

    throw new ApiError(payload?.error ?? `The server answered ${response.status}.`, response.status);
  }

  return response.blob();
}

/**
 * Follows a stream of messages the backend writes, until it ends or `signal` stops it.
 *
 * The body is server-sent events, read by hand rather than by an `EventSource`: that one
 * cannot send the ticket. The stream comes straight from the backend rather than through
 * this site's server, which would otherwise be held open for as long as somebody watches.
 */
export async function apiStream(
  path: string,
  options: { ticket: string; signal: AbortSignal; onMessage: (data: string) => void },
): Promise<void> {
  const headers = { Accept: 'text/event-stream', Authorization: `Bearer ${options.ticket}` };

  let response: Response;
  try {
    response = await fetch(`${publicBackendUrl}${path}`, {
      headers,
      cache: 'no-store',
      signal: options.signal,
    });
  } catch {
    throw new ApiError('Could not reach the server. Is it running?', 0);
  }

  if (!response.ok || response.body === null) {
    const payload = (await response.json().catch(() => undefined)) as { error?: string } | undefined;

    throw new ApiError(payload?.error ?? `The server answered ${response.status}.`, response.status);
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let waiting = '';

  for (;;) {
    const { done, value } = await reader.read();

    if (done) {
      return;
    }

    const parts = (waiting + value).split('\n\n');
    waiting = parts.pop() ?? '';

    for (const part of parts) {
      // A line of its own that is not data is the heartbeat.
      if (part.startsWith('data: ')) {
        options.onMessage(part.slice('data: '.length));
      }
    }
  }
}
