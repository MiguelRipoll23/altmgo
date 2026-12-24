import { serve } from '@hono/node-server';
import { getConnInfo } from '@hono/node-server/conninfo';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { Context } from 'hono';
import { readFileSync } from 'node:fs';
import { createServer as createHttpServer } from 'node:http';
import { createServer as createHttpsServer } from 'node:https';
import { allowedOrigins } from './allowedOrigins.js';
import { isProxyHop } from './clientAddress.js';
import app from './index.js';

/**
 * The backend's front door: one port handing everything under `/api` to the Hono app.
 *
 * It serves HTTPS when a certificate pair is named in `TLS_CERTIFICATE_PATH` and
 * `TLS_CERTIFICATE_KEY_PATH` — the same pair the sibling mgo2-http deployment
 * serves, mounted from a Kubernetes Secret — and plain HTTP otherwise, which is
 * how it runs locally.
 *
 * The site is its own deployment on Vercel and calls this container at
 * https://altmgo.duckdns.org:10000, so the request is cross-origin. The app's
 * CORS middleware answers the preflight, and the caller's address is read from
 * the socket when the client reached this container itself, or from the
 * `x-forwarded-for` a proxy writes when it forwarded the request.
 */
const port = Number(process.env.PORT ?? 9090);

const certificatePath = process.env.TLS_CERTIFICATE_PATH;
const certificateKeyPath = process.env.TLS_CERTIFICATE_KEY_PATH;
const tls =
  certificatePath && certificateKeyPath
    ? {
        cert: readFileSync(certificatePath),
        key: readFileSync(certificateKeyPath),
      }
    : undefined;

const server = new Hono();

// The frontend asks for this on load to tell a reachable backend from a network
// that has not joined the tailnet yet, so the answer has to be readable from the
// Vercel origin.
server.use(
  '/health',
  cors({ origin: allowedOrigins, allowMethods: ['GET', 'OPTIONS'], maxAge: 86400 }),
);

server.get('/health', (context) =>
  context.json({ service: 'altmgo-backend', status: 'ok' }),
);

/**
 * Re-dispatches an API request into the existing app, naming the caller from
 * the socket the request arrived on.
 *
 * The app reads the visitor's address from `x-forwarded-for` because Vercel
 * puts it there. A container receives the connection itself, so the socket is
 * the honest source — and it is written over any header the client sent, so a
 * browser cannot name somebody else's address.
 */
function handleApi(context: Context) {
  const peer = getConnInfo(context).remote.address;

  // A proxy hop reports the visitor in `x-forwarded-for`, and the Funnel even
  // replaces a header the client sent with the address it observed. A client
  // that reached this container itself is the socket, and writing the socket
  // over the header is what keeps a browser from naming somebody else's
  // address - which is why the condition is not simply "prefer the header".
  if (peer && !(isProxyHop(peer) && context.req.header('x-forwarded-for'))) {
    context.req.raw.headers.set('x-forwarded-for', peer);
  }

  return app.fetch(context.req.raw);
}

server.all('/api', handleApi);
server.all('/api/*', handleApi);

server.notFound((context) => context.json({ error: 'Not found.' }, 404));

serve(
  {
    fetch: server.fetch,
    port,
    hostname: '0.0.0.0',
    ...(tls
      ? { createServer: createHttpsServer, serverOptions: tls }
      : { createServer: createHttpServer }),
  },
  (info) => {
    console.log(`altmgo-backend listening on ${tls ? 'https' : 'http'}://${info.address}:${info.port}`);
  },
);
