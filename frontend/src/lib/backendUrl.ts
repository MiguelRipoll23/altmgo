const defaultBackendUrl = 'https://altmgo.duckdns.org:10000';

/**
 * Origin of the backend as a browser reaches it. Only the live view's stream and the
 * health check go there directly; every other call goes through this site's server,
 * which holds the session.
 */
export const publicBackendUrl = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? defaultBackendUrl
).replace(/\/+$/, '');

/**
 * Origin of the backend as this site's server reaches it: `API_BASE_URL` when it is set,
 * since a container in the cluster can reach the backend's Service without leaving it.
 */
export const serverBackendUrl = (process.env.API_BASE_URL ?? publicBackendUrl).replace(/\/+$/, '');
