'use client';

import { ChevronDown, LockKeyhole, Server, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { formatNumber } from './DataDisplay';
import { ruleName } from '../lib/gameModes';
import { mapName } from '../lib/maps';
import { cn } from '../lib/utils';
import { characterLevel } from '../lib/game';
import { MapPlate } from './MapPlate';
import { PingIndicator } from './PingIndicator';
import { CardTeams, type GameMember } from './game/CardTeams';

/** One hosted room, as the API reports it. */
export type Game = {
  id: number;
  name: string;
  comment: string;
  hostName: string | null;
  dedicated: boolean;
  hostClan: { id: number; name: string; hasEmblem: boolean } | null;
  lobbyName: string | null;
  players: number;
  maximumPlayers: number;
  /** The rule the room's current round is played on, as the client numbers them. */
  rule: number;
  /** The client's map number for the map the room is on, zero when it names none. */
  map: number;
  status: number;
  hasPassword: boolean;
  /** The ping the host's own client reported, in milliseconds. */
  ping: number;
  /** The room's members and their sides; absent from an older backend. */
  members?: GameMember[];
};

/**
 * One hosted game, drawn full width as the lobby's Join Game screen draws a row:
 * the game's name and PLAYER count on an orange-lit bar, the MAP / RULE / AVG.
 * LEVEL / HOST footer stencilled in teal beneath it, the host's comment under
 * its own label, and the two teams to the right. The map sits at the left as a
 * vector plate, so it stays sharp at any width.
 *
 * On a phone the card folds down to its bar and a one-line map and rule, so a
 * list of rooms is not a column of screen-tall cards; the toggle at its foot
 * opens the map, the details and the teams.
 */
export function GameCard({ game }: { game: Game }) {
  const full = game.maximumPlayers > 0 && game.players >= game.maximumPlayers;
  const fill = game.maximumPlayers > 0 ? Math.min(1, game.players / game.maximumPlayers) : 0;
  const members = game.members ?? [];
  const comment = game.comment.trim();
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="group mgo-panel overflow-hidden transition-colors hover:border-mgo-orange/70">
      <Link
        href={`/dashboard/games/${game.id}`}
        className="flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:flex-row"
        aria-label={`View details for ${game.name}`}
      >
        <div
          className={cn(
            'relative aspect-[3/1] w-full shrink-0 overflow-hidden sm:block sm:aspect-auto sm:w-48 xl:w-56',
            expanded ? 'block' : 'hidden',
          )}
        >
          <MapPlate map={game.map} className="absolute inset-0" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* The orange-lit row the join screen draws for the selected game. */}
          <div className="flex items-center gap-3 bg-gradient-to-r from-mgo-orange-deep/80 to-mgo-orange-deep/20 px-3 py-1.5 transition-colors group-hover:from-mgo-orange/85 group-hover:to-mgo-orange-deep/40">
            <h3 className="min-w-0 flex-1 truncate text-lg font-bold text-white">{game.name}</h3>
            {game.dedicated ? (
              <span
                className="flex shrink-0 items-center gap-1 bg-black/45 px-1.5 py-0.5 font-label text-[11px] uppercase tracking-[0.14em] text-mgo-teal"
                title="Hosted by the gameplay server"
              >
                <Server className="size-3" aria-hidden="true" />
                Server
              </span>
            ) : null}
            {game.hasPassword ? (
              <span className="shrink-0 bg-black/45 p-1 text-mgo-orange" title="Password protected">
                <LockKeyhole className="size-3.5" aria-hidden="true" />
                <span className="sr-only">Password protected</span>
              </span>
            ) : null}
            <span
              className={cn(
                'flex shrink-0 items-baseline gap-1 font-display text-xl font-extrabold tabular-nums',
                full ? 'text-mgo-alert' : 'text-white',
              )}
              aria-label={`${game.players} of ${game.maximumPlayers} players`}
            >
              <UserRound className="size-4 self-center opacity-80" aria-hidden="true" />
              {formatNumber(game.players)}
              <span className="text-base font-semibold text-white/70">/{formatNumber(game.maximumPlayers)}</span>
            </span>
          </div>
          <div className="h-0.5 bg-black/40" aria-hidden="true">
            <div className="h-full bg-mgo-teal" style={{ width: `${Math.round(fill * 100)}%` }} />
          </div>

          <p className={cn('truncate px-3 py-1.5 text-sm text-foreground/85 sm:hidden', expanded && 'hidden')}>
            {mapName(game.map)} · {ruleName(game.rule)}
          </p>

          <div
            className={cn(
              'flex-1 gap-x-6 gap-y-3 px-3 py-2.5 sm:grid xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]',
              expanded ? 'grid' : 'hidden',
            )}
          >
            <div className="flex min-w-0 flex-col gap-2.5">
              <dl className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-x-4 gap-y-1.5">
                <Field label="Map">{mapName(game.map)}</Field>
                <Field label="Rule">{ruleName(game.rule)}</Field>
                <Field label="Avg. level">{averageLevel(members)}</Field>
                <Field label="Ping">
                  <PingIndicator ping={game.ping} />
                </Field>
                <Field label="Host">{game.hostName ?? '—'}</Field>
                <Field label="Clan">{game.hostClan?.name ?? '—'}</Field>
              </dl>

              <div className="min-w-0">
                <p className="mgo-label text-[11px]">Comment</p>
                <p className="line-clamp-2 text-base text-mgo-teal">
                  {comment === '' ? <span className="text-muted-foreground">No comment</span> : comment}
                </p>
              </div>
            </div>

            <CardTeams rule={game.rule} members={members} maximumPlayers={game.maximumPlayers} />
          </div>
        </div>
      </Link>

      <button
        type="button"
        onClick={() => setExpanded((open) => !open)}
        aria-expanded={expanded}
        className="flex w-full cursor-pointer items-center justify-center gap-1 border-t border-border/70 py-1.5 font-label text-xs uppercase tracking-[0.14em] text-mgo-teal sm:hidden"
      >
        {expanded ? 'Hide details' : 'Show details'}
        <ChevronDown className={cn('size-4 transition-transform', expanded && 'rotate-180')} aria-hidden="true" />
      </button>
    </div>
  );
}

/** A stencilled label over its value, as the join screen's footer prints them. */
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="mgo-label text-[11px]">{label}</dt>
      <dd className="truncate font-display text-base font-bold leading-tight text-white">{children}</dd>
    </div>
  );
}

/** The mean level of the room's players, bots left out; a dash when none is in. */
function averageLevel(members: GameMember[]): string {
  const players = members.filter((member) => !member.bot);

  if (players.length === 0) {
    return '—';
  }

  const total = players.reduce((sum, member) => sum + characterLevel(member.experience), 0);

  return formatNumber(Math.round(total / players.length));
}
