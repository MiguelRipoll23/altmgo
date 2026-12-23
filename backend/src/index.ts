import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { allowedOrigins } from './allowedOrigins.js';
import type { AppBindings } from './authentication.js';
import { authenticationRoutes } from './routes/authenticationRoutes.js';
import { characterRoutes } from './routes/characterRoutes.js';
import { addressRoutes } from './routes/addressRoutes.js';
import { clanRoutes } from './routes/clanRoutes.js';
import { dashboardRoutes } from './routes/dashboardRoutes.js';
import { gameplayServerRoutes } from './routes/gameplayServerRoutes.js';
import { liveGameRoutes } from './routes/liveGameRoutes.js';
import { serverPulseRoutes } from './routes/serverPulse.js';

/**
 * Vercel finds the backend by this default export — from `app`, `index` or
 * `server` at the project root or under `src/` — and routes every request to it,
 * letting Hono's own router match the path. Nothing else has to be configured.
 *
 * Every route lives under `/api`, because the frontend is its own deployment and
 * reaches this one across origins — the prefix is what makes that addressable,
 * and what keeps the bare root free to answer something useful to a visitor who
 * opened the API by hand.
 *
 * Public routes live in the root route table (the same table that owns `/` and
 * the authentication routes), and dashboard routes live in dashboardRoutes,
 * because the root table is the one thing any visitor touches before they are
 * signed in and dashboardRoutes is the one thing only a signed-in account touches
 * after.
 */
const app = new Hono<AppBindings>();

app.use('*', logger());

// The site's own server makes every call but one: the live view's stream, which a browser
// opens here directly and across origins. Nothing here is authenticated by a cookie, so
// the browser's credential rules do not apply; the origins are listed so only the site
// itself may read the responses.
app.use(
  '/api/*',
  cors({
    origin: allowedOrigins,
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
    maxAge: 86400,
  }),
);

app.get('/', (context) => context.json({ service: 'altmgo-backend', status: 'ok' }));

app.route('/api', authenticationRoutes);
app.route('/api', characterRoutes);
app.route('/api', addressRoutes);
app.route('/api', clanRoutes);
app.route('/api', dashboardRoutes);
app.route('/api', gameplayServerRoutes);
app.route('/api', liveGameRoutes);
app.route('/api/server', serverPulseRoutes);

app.notFound((context) => context.json({ error: 'Not found.' }, 404));

// A thrown error is answered as JSON like everything else, so the browser can
// read the reason rather than parsing a Vercel error page.
app.onError((error, context) => {
  console.error(error);

  return context.json({ error: error.message || 'Unexpected server error.' }, 500);
});

export default app;
