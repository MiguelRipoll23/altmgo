/** Whether this build is served over TLS, which every deployment is and `next dev` is not. */
const isDeployed = process.env.NODE_ENV === 'production';

/**
 * Name of the cookie the session token is kept in.
 *
 * The browser reads it to send the token to the backend directly, and the site's
 * middleware checks it before drawing a dashboard page. The `__Host-` prefix holds
 * a browser to `Secure`, for the whole site and for no other host.
 */
export const SessionCookieName = isDeployed ? '__Host-altmgo_session' : 'altmgo_session';

/** The cookie sessions were kept in before the site was split from the API. */
export const RetiredSessionCookieName = 'altmgo_session';

/** As long as the backend's token is good for, so the cookie does not outlive it. */
export const MaximumAgeSeconds = 7 * 24 * 60 * 60;

/** How the session cookie is written: readable by the site's scripts, over TLS only. */
export const SessionCookieOptions = {
  httpOnly: false,
  secure: isDeployed,
  sameSite: 'lax',
  path: '/',
  maxAge: MaximumAgeSeconds,
} as const;

/** The session token the browser holds, or undefined when it has none. */
export function readSessionToken(): string | undefined {
  if (typeof document === 'undefined') {
    return undefined;
  }

  const prefix = `${SessionCookieName}=`;
  const entry = document.cookie.split('; ').find((part) => part.startsWith(prefix));
  if (entry === undefined) {
    return undefined;
  }

  try {
    return decodeURIComponent(entry.slice(prefix.length));
  } catch {
    return undefined;
  }
}

/** Keeps the token the backend answered with in the browser's cookie. */
export function writeSessionToken(token: string): void {
  if (typeof document === 'undefined') {
    return;
  }

  if (RetiredSessionCookieName !== SessionCookieName) {
    document.cookie = `${RetiredSessionCookieName}=; Path=/; Max-Age=0; SameSite=Lax`;
  }

  const secure = isDeployed ? '; Secure' : '';
  document.cookie = `${SessionCookieName}=${encodeURIComponent(token)}; Path=/; Max-Age=${MaximumAgeSeconds}; SameSite=Lax${secure}`;
}
