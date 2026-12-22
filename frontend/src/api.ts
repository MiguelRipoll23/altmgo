/**
 * Origin of the backend deployment.
 *
 * The browser calls it directly, never through this site's server: sign-in and
 * the address publish read the caller's public address from the connection, and
 * a hop through the Next.js server would name the server instead.
 *
 * The server renders signed-in pages against `API_BASE_URL` when it is set — a
 * container in the cluster can reach the backend's Service without leaving it —
 * and against the same public origin as the browser otherwise.
 */
const publicApiBaseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'https://raspberrypi.tailbb45e2.ts.net:10000';

const apiBaseUrl = (
  (typeof window === 'undefined' ? process.env.API_BASE_URL : undefined) ?? publicApiBaseUrl
).replace(/\/+$/, '');

export async function isBackendReachable(): Promise<boolean> {
  try {
    const response = await fetch(`${apiBaseUrl}/health`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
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

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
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
 * in memory and awkward to hand to an `<img>` any other way: the request has to be
 * made by hand here precisely because the browser fetching an image by URL cannot
 * send the session token along with it.
 *
 * A refusal is still answered as JSON by every route, including this one, so the
 * reason is read out of it the same way rather than reported as a bare status.
 */
export async function apiBlob(path: string, options: RequestOptions = {}): Promise<Blob> {
  const headers: Record<string, string> = {};

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers,
    });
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
 * cannot send the session token, for the same reason an `<img>` cannot.
 */
export async function apiStream(
  path: string,
  options: { token?: string; signal: AbortSignal; onMessage: (data: string) => void },
): Promise<void> {
  const headers: Record<string, string> = { Accept: 'text/event-stream' };

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, { headers, cache: 'no-store', signal: options.signal });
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
