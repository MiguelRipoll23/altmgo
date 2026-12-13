# altmgo frontend

Next.js (App Router) + React + Tailwind, rendered on the server and in the browser, on Node.js 26.
The Vercel project's **Root Directory is `frontend`**, where its `vercel.json` names the framework;
`Dockerfile.frontend` at the repository root builds the same site as a standalone container.

The session token is kept in the `altmgo_session` cookie, so the server can render signed-in pages:
the dashboard frame, the profile (`/dashboard/characters/:id`) and the game page
(`/dashboard/games/:id`) arrive filled in. `src/proxy.ts` sends a browser without the cookie to the
front door. Sign-in and the address publish are still called from the browser itself, because the
backend reads the caller's public address from that connection.

## Pages

| path | what it is |
| --- | --- |
| `/` | the front door / — welcome, sign in, and register on one page |
| `/dashboard` | the server's figures and the caller's published address, whose tile carries the update button |
| `/dashboard/characters`, `/dashboard/characters/:id` | the caller's own characters, and one as the game's Personal Stats screen: grade, level, reward, play time, the clan and its emblem, the battle record paged by rule, the latest rounds, and the address the character is joined at, with the buttons that change or detect it |
| `/dashboard/news`, `/dashboard/news/:id` | the published news, and one item on a page of its own so it can be linked to |
| `/dashboard/mail` | redirects to the inbox; the other mailbox is `/dashboard/mail/outbox` |
| `/dashboard/mail/inbox/:id`, `/dashboard/mail/outbox/:id` | one message, under the mailbox it was opened from |
| `/dashboard/clans`, `/dashboard/clans/:id` | the clan directory as cards carrying each clan's own emblem, and one clan with its emblem and roster |
| `/dashboard/games`, `/dashboard/games/:id` | the current games list, and one game with its Red and Blue teams (bots included), rotation and settings |
| `/dashboard/survival/events`, `/dashboard/survival/events/:id`, `/dashboard/survival/teams` | the Survival schedule, one event, and the ladder |
| `/dashboard/tournament`, `/dashboard/tournament/:id{,/bracket,/fixtures}` | the tournament list, and one event's registrations, bracket and fixtures |
| `/dashboard/rankings/players`, `/dashboard/rankings/clans` | the player and clan boards, as two pages |
| anything else | not found |

Every one of these reads. There is no control on any page that changes what the server holds, because
a value written in the browser is a second source of truth for something the game is already the
source of, and the two disagree the moment the client acts on its own copy.

## Styling

The look is the game's own lobby screens, defined once in `src/index.css`: near-black teal glass
panels, the `#F0913A` orange for whatever is selected, teal stencilled labels, scanlines, and red and
blue for the two sides. The menu's selected option is cut at its top-left corner with the shadow of its
background fallen behind it (`.mgo-selected`). The cut is a `clip-path` polygon. Where
`corner-shape: bevel` exists (Chrome and Edge 139+, Safari 27.3) an uncut-border shape bevels the
corner itself instead, so its focus ring and shadows follow the cut; a shape whose cut edge carries a
border keeps the clip and the redrawn edge in every browser, because a browser paints a beveled
border at its own weight rather than the straight edges'.

## Environment

| name | what it is |
| --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | origin of the API the browser calls, no trailing slash; unset in production, where it defaults to the backend's Funnel address |
| `API_BASE_URL` | origin the Next.js server renders pages against; defaults to the one above |

## Commands

```sh
pnpm install         # once, at the repository root — this is a pnpm workspace
pnpm run dev         # next dev, on http://localhost:3000
pnpm run build       # next build (type-checked with the project's TypeScript)
pnpm run typecheck
```

## Notes worth keeping

- **The token is in localStorage.** It is a bearer token with no cookie behind it, so it cannot be
  marked httpOnly and localStorage is the only place a page can keep one across reloads. A token the
  backend stops accepting is treated as the end of a session, not as an error to display.
- **The account name comes from the server, not the token.** The token carries a display name as a
  claim, but that is a snapshot from whenever it was issued, so a renamed account would be greeted by
  the old one until the session expired. `GET /api/account` reads the row instead, and the sidebar
  waits for it rather than printing the name it happened to be given.
- **Signing in publishes the address, and says whether it could.** `POST /api/auth/login` writes the
  caller's address for every character that has a connection row and answers with a `discoverable`
  boolean — true when the account has such a character at all. Nothing publishes without a session
  token, so no prefetcher or scanner can act on a player's behalf.
- **"Discoverable" is a state, not a button.** For fifteen seconds after a discoverable sign-in the
  overview's address tile says so rather than offering an action that would do nothing, and then goes
  back to offering itself. It says only that — no counter, since a number to watch is a thing to wait
  on rather than a thing to read. The answer is held in a module variable, not in
  `localStorage`, so a reload drops it — a reader who reloads is saying they are no longer looking at
  the moment they arrived at. The window is counted from a wall-clock deadline rather than by
  decrementing a number, so a browser throttling timers in a background tab cannot stretch it.
- **An account with no connection row still gets the button.** That is the only case where it is
  worth anything: the fix is to open a game and press it, and a disabled control cannot deliver that.
  A publish that corrected nothing reports one of two sentences, because it means either that the
  stored address was already right — nothing to do — or that no character has ever connected, which
  needs the opposite of doing nothing.
- **The clans are cards because a clan is recognised, not scanned.** The emblem the clan drew in the
  game is the one part of it that is not a figure, and a table has nowhere to put a picture — so the
  emblem had no place on the page at all until the directory became a grid. The band is square
  because the emblem is 32×32, and the emblem is held to its own pixels rather than scaled smoothly,
  since a 32×32 drawing interpolated up is a blur. A clan that drew nothing, and one whose emblem
  fails to load, both show a flag: a broken-image icon would say less about the clan than the icon
  that stands in for every clan the game has no emblem for.
- **The emblem is one component at every size the site draws it.** `ClanEmblem` draws the square and
  takes its width as a prop: a full-width band on the directory's cards, 96px beside the clan's
  figures, 48px beside the clan's name on a character's page, and a 24px chip on the character cards
  — a square the width of a panel would push a roster a long way down the page for a 32px drawing.
  The same emblem in all four places is the point: a clan is recognised by its emblem, so every page
  that names one had better agree on what it looks like. The flag drawn in place of a missing emblem
  is half the band's width for the same reason, since one icon size cannot sit in both a chip and a
  96px square.
- **The emblem is fetched as a blob, not pointed at.** An `<img src>` cannot send the session token,
  so the card calls `apiBlob` — the one response the API serves that is not JSON — and shows the
  result from an object URL, which is revoked when the card goes away rather than left to the
  collector. The directory carries only a `hasEmblem` boolean and the picture is asked for just for
  the clans that have one.
