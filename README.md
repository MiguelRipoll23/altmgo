# AltMGO

The companion site for the AltMGO game server: accounts, the characters they own, and the page a
tailnet host is sent to so their game can be joined from outside their network.

One repository, two deployments:

| folder | what it is |
| --- | --- |
| `frontend/` | Next.js + React + Tailwind site rendered on the server and in the browser, deployed to Vercel (Root Directory `frontend`, Node.js 26) |
| `backend/` | Hono app over the game's Postgres, deployed to k3s as `mgo2-web-backend` |
| `deploy/` | the k3s Deployment and Service for the backend |

The site is on Vercel and the API is a TLS container in the cluster, reached at
`https://altmgo.duckdns.org:10000`. The browser calls the backend directly and sends its session
token in the `Authorization` header.

The address the site publishes is the one the browser reads from a service outside the network,
so a host on the tailnet publishes the address their console is reachable at rather than the tailnet
address no console outside it can join.

## What it does

- **Register and sign in** with the credentials the game itself uses. An account made here can be
  signed into in game and the other way round, because both store the same password digest over the
  same `accounts` row.
- **A dashboard** with a fixed sidebar of sections — overview, characters, news, mail, clans, games,
  survival, tournament and rankings — reading the game server's own tables. The overview leads with
  how many players are connected and which gameplay lobby each is in, taken from `character_presence`
  rather than from a total the server keeps, so the count and the list beside it are the same reading
  of the same moment. Only `type_id = 2` rows are listed: the gate and the account server are
  permanent services nobody plays on. It also shows the public address the signed-in account's most
  recently active character publishes, with a button to re-publish it after a network change.
- **Almost every page reads.** The controls that change what the server holds are a dedicated
  server's game settings and the staff's global settings; both go through the game server's own API.
  For the rest, that is deliberate rather than unfinished: the ladder, the bracket, the rosters, the news and
  the mail are all written by the game and the players, and a browser that could also write them
  would be a second source of truth for each — one the client knows nothing about, and whose next
  read contradicts it.
- **Every page but the admin ones is open to any signed-in account.** `/dashboard/admin` is for staff:
  accounts with a `manager` (administrator) or `moderator` row in the game's `account_roles`. The
  things an account may read about are its own characters and its own mail, and the queries name the
  account in the lookup rather than filtering afterwards, so another account's rows are never found.
- **The interface is shadcn/ui on Radix, with lucide icons.** The components live in
  `frontend/src/components/ui/` and the design tokens in `frontend/src/index.css`, so a colour is
  changed in one place rather than written into every page.
- **Making a game joinable.** A host whose game is reachable only on the tailnet the players share is
  sent a chat line in game: `Go to <site> and sign in to make your game joinable to other players
  outside your network`. Signing in publishes the caller's public address for every character of the
  account that has a connection row, and the dashboard says whether that made it discoverable.

## Environment variables

The Vercel project's default API origin is the cluster's backend. `NEXT_PUBLIC_API_BASE_URL` is what
a local frontend sets to reach a backend on another port. `TURNSTILE_SITE_KEY` overrides the public
sitekey of the registration widget. `altmgo.vercel.app` uses the production sitekey by default.

The `altmgo-backend` Deployment reads these from the `altmgo-secrets` Secret in the `altmgo`
namespace:

| name | what it is |
| --- | --- |
| `DATABASE_URL` | the game's Postgres URL, e.g. `postgresql://user:password@mgo2-postgres:5432/mgo2` |
| `JWT_SECRET` | signs this site's session tokens |
| `TURNSTILE_SECRET_KEY` | verifies registration tokens with Cloudflare |

`JWT_SECRET` signs this site's own session tokens, and nothing outside this app verifies them — so it
does **not** have to be the game server's secret, and a value of its own is better. It is still a real
secret: it is what makes a token the backend issues unforgeable, so keep it in the secret, never in
the repository.

## Local development

```sh
pnpm install                  # once, at the root — this is a pnpm workspace

(cd backend && cp .env.example .env)        # set DATABASE_URL and JWT_SECRET in backend/.env
(cd frontend && cp .env.example .env.local)

pnpm run dev                  # next dev, on http://localhost:3000

# the API, in another shell
pnpm --filter backend run dev        # builds and serves on http://localhost:9090
```

Locally the backend runs without TLS, so the frontend's `NEXT_PUBLIC_API_BASE_URL` is
`http://localhost:9090`. Deployed, the frontend defaults to `https://altmgo.duckdns.org:10000` and the
variable is unset.
The example environment files include Cloudflare's matching local test keys.

## Deploying

The site and the API are deployed separately.

**Frontend (Vercel).** Set the Root Directory to `frontend`. On `altmgo.vercel.app`, the site uses
the public sitekey of the Managed **AltMGO registration** widget. Add its matching
`TURNSTILE_SECRET_KEY` to the backend Secret before deploying.

**Backend (k3s).** Argo CD deploys it from `deploy/`, so a push to `main` is the whole deploy: CI
builds `ghcr.io/miguelripoll23/altmgo-backend:sha-<commit>` and writes that tag into
`deploy/backend/deployment.yaml`, and Argo syncs the changed pod template onto the new image. Nothing
has to be restarted by hand. The secrets it reads, the registry credential, and a no-registry build
for a cluster that cannot pull are in `deploy/README.md`. The Service is a `LoadBalancer` on the
node's Tailscale address, port 10000. The backend serves HTTPS itself with the same certificate the
`mgo2-http` deployment uses, copied into the `altmgo` namespace, so the API is at
`https://altmgo.duckdns.org:10000` and only a client on the tailnet can reach it.

## Publishing the address

A host's game is reachable at the address the game server saw their client at — which on a tailnet is
the tailnet address, reachable by the players and by nobody else. Signing in corrects it: the browser
asks `https://api4.ipify.org` for the address it leaves the house by and sends it with the sign-in,
and the site writes that where the game server hands it out. The lookup belongs in the browser
because the backend only ever sees the address a request arrived from, which is the tailnet's when
the browser is on the tailnet — the one address the game cannot be joined at. A lookup that fails
leaves the backend reading the request, so a sign-in still works and the player can type the address
instead.

The write happens at `POST /api/auth/login`, and the response carries a `discoverable` boolean so the
page knows whether it had anywhere to write. It covers every character of the account that signed in
and holds a row in `character_connections` — that is, every character the game server has seen.
**The connection table is the only thing consulted.** A row there means there is an address to
correct; no row means there is no endpoint anyone will read, so nothing is written for it, and the
sign-in says so rather than treating it as a failure the player did nothing to cause.

The write is a no-op for a row that already holds the address, and the server says so by leaving that
character out of the list it answers with. That list is what tells the dashboard whether anything
actually happened, which is the difference between "your game is now discoverable" and a request that
was merely made: publishing happens on arrival, so without it every visit would claim a correction
that never occurred.

Whether the character is in a room is deliberately **not** asked. The row outlives the room, the game
server overwrites the address when a client registers its endpoint and again when a host's own game
server starts, and a game opened after signing in is a reason to press refresh rather than a reason
the sign-in did nothing:

```sql
update character_connections
set public_ip = :address, updated_at = now()
where character_id = :character_id
```

Only the address is corrected. The port the client listens on is already right, because the client
reports it itself; only the address the server saw was wrong, since it saw the tailnet one.

Three properties of the address are worth knowing, because they are what the design is:

- It is the **caller's**, either detected by the caller's own browser or typed by them for their own
  character. Nobody can publish an address for somebody else's game, and a token is the whole
  permission.
- It is **IPv4 only**. The game stores the address in a sixteen-byte field, so a v6 connection has
  nowhere to publish and is refused rather than truncated.
- It is **superseded by the game server**. The server writes what it saw when a client registers its
  endpoint, and again when a host's own game server starts, so a corrected address survives only
  until one of those happens again. That is why the dashboard keeps a refresh button: open the game,
  then press it.
