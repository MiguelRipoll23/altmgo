import { SessionCookieName } from './lib/sessionCookie';

/**
 * Where the session token lives between visits: a cookie, so the server that
 * renders a signed-in page can read it as well as the browser.
 *
 * It is written here rather than by the server because the token comes from the
 * backend's own sign-in, which the browser calls directly — the backend reads the
 * caller's public address from that connection. It is not httpOnly for the same
 * reason: the browser still sends it to the backend as a bearer token.
 *
 * Tokens from before the move to a cookie were kept in localStorage; one found
 * there is moved over the first time it is read.
 */
const legacyStorageKey = 'altmgo.session';

const MaximumAgeSeconds = 30 * 24 * 60 * 60;

function readCookie(): string | undefined {
  const prefix = `${SessionCookieName}=`;
  const entry = document.cookie.split('; ').find((part) => part.startsWith(prefix));

  return entry === undefined ? undefined : decodeURIComponent(entry.slice(prefix.length));
}

/** Returns the stored token, or nothing when nobody is signed in. */
export function readSessionToken(): string | undefined {
  if (typeof document === 'undefined') {
    return undefined;
  }

  const token = readCookie();
  if (token !== undefined) {
    return token;
  }

  const legacy = window.localStorage.getItem(legacyStorageKey) ?? undefined;
  if (legacy !== undefined) {
    writeSessionToken(legacy);
    window.localStorage.removeItem(legacyStorageKey);
  }

  return legacy;
}

/** Stores the token a sign-in answered with. */
export function writeSessionToken(token: string): void {
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';

  document.cookie =
    `${SessionCookieName}=${encodeURIComponent(token)}; Path=/; Max-Age=${MaximumAgeSeconds}; SameSite=Lax${secure}`;
}

/** Forgets the token, signing the browser out. */
export function clearSessionToken(): void {
  document.cookie = `${SessionCookieName}=; Path=/; Max-Age=0; SameSite=Lax`;
  window.localStorage.removeItem(legacyStorageKey);
  signedInAs = null;
}

/**
 * What the last sign-in answered about the address, and when it was asked.
 *
 * It is a variable in this module and not a second entry in localStorage, on
 * purpose. The sign-in's answer is about the moment it happened — "your game is
 * discoverable *now*", which a tile shows for fifteen seconds and then stops — so
 * keeping it across a reload would show a reader the state of a sign-in that
 * happened an hour ago, and keeping it anywhere durable would be the same
 * staleness the token's own display-name claim had. Reloading the page is
 * precisely a reader saying they are no longer looking at the moment they arrived
 * at, and losing this with it is the behaviour rather than a limitation.
 */
let signedInAs: { discoverable: boolean; at: number } | null = null;

/** Records what a sign-in answered about the account's published address. */
export function rememberSignIn(discoverable: boolean): void {
  signedInAs = { discoverable, at: Date.now() };
}

/**
 * How many seconds of the window a reader who has just signed in has left, or
 * nothing when there is no window to count down.
 *
 * Nothing comes back for an account the sign-in said was not discoverable, and
 * nothing comes back once the window has passed — so a tile that asks can go on
 * asking without having to decide when to stop.
 */
export function discoverableSecondsLeft(windowSeconds: number): number | null {
  if (signedInAs === null || !signedInAs.discoverable) {
    return null;
  }

  const left = windowSeconds - Math.floor((Date.now() - signedInAs.at) / 1000);

  return left > 0 ? left : null;
}
