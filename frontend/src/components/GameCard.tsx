'use client';

import { ChevronDown, LockKeyhole, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { formatNumber } from './DataDisplay';
import { ruleName } from '../lib/gameModes';
import { mapName } from '../lib/maps';
import { cn } from '../lib/utils';
import { characterLevel } from '../lib/game';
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
 * the game's name on an orange-lit bar, the room's places as a strip of slots
 * beneath it, the MAP / RULE / HOST footer stencilled in teal, the host's comment
 * under its own label, and the two teams to the right.
 *
 * On a phone the card folds down to its bar, its slots and a one-line map and
 * rule, so a list of rooms is not a column of screen-tall cards; the toggle at
 * its foot opens the details and the teams.
 */
export function GameCard({ game }: { game: Game }) {
  const full = game.maximumPlayers > 0 && game.players >= game.maximumPlayers;
  const members = game.members ?? [];
  const bots = members.filter((member) => member.bot).length;
  const comment = game.comment.trim();
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="group mgo-panel overflow-hidden transition-colors hover:border-mgo-orange/70">
      <Link
        href={`/dashboard/games/${game.id}`}
        className="flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        aria-label={`View details for ${game.name}`}
      >
        {/* The orange-lit row the join screen draws for the selected game. */}
        <div className="flex items-center gap-3 bg-gradient-to-r from-mgo-orange-deep/80 to-mgo-orange-deep/20 px-3 py-1.5 transition-colors group-hover:from-mgo-orange/85 group-hover:to-mgo-orange-deep/40">
          <h3 className="min-w-0 flex-1 truncate text-lg font-bold text-white">{game.name}</h3>
          {game.hasPassword ? (
            <span className="shrink-0 bg-black/45 p-1 text-mgo-orange" title="Password protected">
              <LockKeyhole className="size-3.5" aria-hidden="true" />
              <span className="sr-only">Password protected</span>
            </span>
          ) : null}
          {game.lobbyName === null ? null : (
            <span className="hidden shrink-0 truncate font-label text-[11px] uppercase tracking-[0.14em] text-white/70 sm:inline">
              {game.lobbyName}
            </span>
          )}
        </div>

        <SlotBar players={game.players} maximumPlayers={game.maximumPlayers} bots={bots} full={full} />

        <p className={cn('truncate px-3 py-1.5 text-sm text-foreground/85 sm:hidden', expanded && 'hidden')}>
          {mapName(game.map)} · {ruleName(game.rule)}
        </p>

        <div
          className={cn(
            'gap-x-6 gap-y-3 px-3 py-2.5 sm:grid lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]',
            expanded ? 'grid' : 'hidden',
          )}
        >
          <div className="flex min-w-0 flex-col gap-2.5">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-4">
              <Field label="Map" wide>{mapName(game.map)}</Field>
              <Field label="Rule" wide>{ruleName(game.rule)}</Field>
              <Field label="Dedicated">
                <YesNo value={game.dedicated} />
              </Field>
              <Field label="Password">
                <YesNo value={game.hasPassword} />
              </Field>
              <Field label="Avg. level">{averageLevel(members)}</Field>
              <Field label="Ping">
                <PingIndicator ping={game.ping} />
              </Field>
              <Field label="Host" wide>{game.hostName ?? '—'}</Field>
              <Field label="Clan" wide>{game.hostClan?.name ?? '—'}</Field>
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

/**
 * The room's places as a strip of slots, one per place: players lit teal, bots
 * a dimmer steel, open places dark. The count is printed at its right.
 */
function SlotBar({
  players,
  maximumPlayers,
  bots,
  full,
}: {
  players: number;
  maximumPlayers: number;
  bots: number;
  full: boolean;
}) {
  const slots = Math.max(maximumPlayers, players);
  const humans = Math.max(0, players - bots);

  return (
    <div className="flex items-center gap-3 border-b border-border/60 bg-black/30 px-3 py-1.5">
      <UserRound className="size-4 shrink-0 text-mgo-teal" aria-hidden="true" />
      <div
        className="flex h-2.5 flex-1 gap-[3px]"
        role="meter"
        aria-label="Players"
        aria-valuemin={0}
        aria-valuemax={slots}
        aria-valuenow={players}
      >
        {Array.from({ length: slots }, (_, index) => (
          <span
            key={index}
            className={cn(
              'h-full flex-1',
              index < humans
                ? full
                  ? 'bg-mgo-alert'
                  : 'bg-mgo-teal'
                : index < players
                  ? 'bg-mgo-steel/70'
                  : 'bg-white/10',
            )}
          />
        ))}
      </div>
      <span
        className={cn(
          'flex shrink-0 items-baseline font-display text-lg font-extrabold tabular-nums',
          full ? 'text-mgo-alert' : 'text-white',
        )}
      >
        {formatNumber(players)}
        <span className="text-sm font-semibold text-white/60">/{formatNumber(maximumPlayers)}</span>
      </span>
    </div>
  );
}

/** A yes or no, lit teal for yes and dimmed for no. */
function YesNo({ value }: { value: boolean }) {
  return <span className={value ? 'text-mgo-teal' : 'text-white/55'}>{value ? 'Yes' : 'No'}</span>;
}

/** A stencilled label over its value, as the join screen's footer prints them. */
function Field({ label, wide = false, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={cn('min-w-0', wide && 'col-span-2')}>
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
