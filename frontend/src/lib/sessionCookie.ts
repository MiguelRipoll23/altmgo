/** Whether this build is served over TLS, which every deployment is and `next dev` is not. */
const isDeployed = process.env.NODE_ENV === 'production';

/**
 * Name of the cookie the session token is kept in.
 *
 * Only this site's server reads it. The `__Host-` prefix holds a browser to that: it
 * refuses the cookie unless it is `Secure`, for the whole site and for no other host.
 */
export const SessionCookieName = isDeployed ? '__Host-altmgo_session' : 'altmgo_session';

/** The cookie sessions were kept in while the page's own scripts could read it. */
export const RetiredSessionCookieName = 'altmgo_session';

/** As long as the backend's token is good for, so the cookie does not outlive it. */
const MaximumAgeSeconds = 7 * 24 * 60 * 60;

/** How the session cookie is written: out of reach of scripts, and over TLS only. */
export const SessionCookieOptions = {
  httpOnly: true,
  secure: isDeployed,
  sameSite: 'lax',
  path: '/',
  maxAge: MaximumAgeSeconds,
} as const;
