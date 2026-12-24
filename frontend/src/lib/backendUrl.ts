const defaultBackendUrl = 'https://altmgo.duckdns.org:10000';

/**
 * Origin of the backend. The browser calls it directly for every request, and
 * sends the session token in the Authorization header.
 */
export const publicBackendUrl = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? defaultBackendUrl
).replace(/\/+$/, '');
