import { forwardToBackend } from '@/lib/backendProxy';

/**
 * The backend, as this site's own pages call it.
 *
 * The session is a cookie no script can read, so a page cannot name the account it is
 * asking for: the browser sends the cookie here and this server turns it into the bearer
 * token the backend takes.
 */
export {
  forwardToBackend as GET,
  forwardToBackend as POST,
  forwardToBackend as PUT,
  forwardToBackend as DELETE,
};
