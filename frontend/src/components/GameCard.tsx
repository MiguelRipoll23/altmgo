import { LockKeyhole, Server, UserRound } from 'lucide-react';
import Link from 'next/link';
import { formatNumber } from './DataDisplay';
import { ruleName } from '../lib/gameModes';
import { mapName } from '../lib/maps';
import { cn } from '../lib/utils';
import { MapPlate } from './MapPlate';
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
 * One hosted game, drawn as the lobby's own Join Game screen draws a row: the
 * game's name and PLAYER count on an orange-lit bar, and the MAP / RULE footer
 * stencilled in teal underneath, with the host's comment in teal below that.
 *
 * The band at the top is the map as a vector sheet rather than a photograph, so
 * the card can be any width without the picture going soft.
 */
export function GameCard({ game }: { game: Game }) {
  const full = game.maximumPlayers > 0 && game.players >= game.maximumPlayers;
  const fill = game.maximumPlayers > 0 ? Math.min(1, game.players / game.maximumPlayers) : 0;

  return (
    <Link
      href={`/dashboard/games/${game.id}`}
      className="group mgo-panel flex h-full flex-col overflow-hidden transition-colors hover:border-mgo-orange/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      aria-label={`View details for ${game.name}`}
    >
      <div className="relative aspect-[2/1] w-full overflow-hidden">
        <MapPlate
          map={game.map}
          className="absolute inset-0 transition-transform duration-500 group-hover:scale-[1.04]"
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-3 pb-2 pt-8">
          <p className="mgo-label text-[11px]">Map</p>
          <p className="truncate font-display text-xl font-extrabold uppercase leading-tight tracking-wide text-white">
            {mapName(game.map)}
          </p>
        </div>

        <span className="absolute right-2 top-2 flex items-center gap-1.5">
          {game.dedicated ? (
            <span
              className="flex items-center gap-1 bg-black/55 px-1.5 py-0.5 font-label text-[11px] uppercase tracking-[0.14em] text-mgo-teal"
              title="Hosted by the gameplay server"
            >
              <Server className="size-3" aria-hidden="true" />
              Server
            </span>
          ) : null}
          {game.hasPassword ? (
            <span className="bg-black/55 p-1 text-mgo-orange" title="Password protected">
              <LockKeyhole className="size-3.5" aria-hidden="true" />
              <span className="sr-only">Password protected</span>
            </span>
          ) : null}
        </span>
      </div>

      {/* The orange-lit row the join screen draws for the selected game. */}
      <div className="flex items-center gap-3 bg-gradient-to-r from-mgo-orange-deep/80 to-mgo-orange-deep/30 px-3 py-2 transition-colors group-hover:from-mgo-orange/85 group-hover:to-mgo-orange-deep/50">
        <h3 className="min-w-0 flex-1 truncate text-lg font-bold text-white">{game.name}</h3>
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

      <div className="px-3 pt-2.5">
        <p className="mgo-label text-[11px]">Rule</p>
        <p className="font-display text-lg font-bold leading-tight text-white">{ruleName(game.rule)}</p>
        <p className="mt-1 truncate text-sm text-muted-foreground">
          <span className="mgo-label mr-2 text-[11px]">Host</span>
          {game.dedicated ? 'Gameplay server' : game.hostName ?? '—'}
        </p>
      </div>

      <div className="px-3 pt-3">
        <CardTeams rule={game.rule} members={game.members ?? []} />
      </div>

      <p className="mt-auto line-clamp-2 px-3 pb-3 pt-2.5 text-base text-mgo-teal">
        {game.comment.trim() === '' ? (
          <span className="text-muted-foreground">No comment</span>
        ) : (
          game.comment
        )}
      </p>
    </Link>
  );
}
