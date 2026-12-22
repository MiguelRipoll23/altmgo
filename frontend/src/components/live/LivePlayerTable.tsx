import { Bot, Plug } from 'lucide-react';
import type { ReactNode } from 'react';
import { characterLevel } from '../../lib/game';
import { playerColor } from '../../lib/live/liveColors';
import { linkQualityPing, roleName } from '../../lib/live/liveFormat';
import type { LivePlayer } from '../../lib/live/liveGameTypes';
import { cn } from '../../lib/utils';
import { ClanEmblem } from '../ClanEmblem';
import { PingIndicator } from '../PingIndicator';

/** A column a screen adds after the ones every list of players has. */
export type PlayerColumn = {
  label: string;
  /** What heads the column, where it is not left bare. */
  heading?: ReactNode;
  className?: string;
  cell: (player: LivePlayer) => ReactNode;
};

/**
 * The list of players the game shows at the briefing and behind the select button: the
 * connection, the name in the colour of its side, the level and the clan's emblem, with no
 * headings between the sides.
 */
export function LivePlayerTable({
  players,
  rule,
  columns,
}: {
  players: LivePlayer[];
  rule: number | null;
  columns: PlayerColumn[];
}) {
  return (
    <div className="mgo-game-table overflow-x-auto">
      <table className="w-full border-collapse font-display text-xs font-semibold sm:text-base">
        <thead className="text-[10px] uppercase tracking-[0.08em] text-mgo-orange/70 sm:text-xs">
          <tr>
            <th className="w-0">
              <span className="sr-only">Connection</span>
            </th>
            <th className="px-2 text-left font-normal">Player name</th>
            <th className="w-0 px-1 font-normal sm:px-2">Level</th>
            <th className="hidden w-0 sm:table-cell">
              <span className="sr-only">Clan</span>
            </th>
            {columns.map(({ label, heading, className }) => (
              <th key={label} className={cn('px-1 font-normal sm:px-2', className)}>
                {heading ?? <span className="sr-only">{label}</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {players.map((player) => (
            <tr key={player.slot}>
              <td className="h-7 pl-1 sm:pl-6">
                <Connection player={player} />
              </td>
              <td className="max-w-0 px-2">
                <PlayerName player={player} rule={rule} />
              </td>
              <td className="px-1 text-center tabular-nums text-[#ffd257]">
                {player.experience === null ? '–' : characterLevel(player.experience)}
              </td>
              <td className="hidden px-6 sm:table-cell">
                {player.clan === null ? null : (
                  <ClanEmblem
                    key={`${player.clan.id}-${player.clan.hasEmblem}`}
                    clanId={player.clan.id}
                    name={player.clan.name}
                    hasEmblem={player.clan.hasEmblem}
                    size="size-6"
                  />
                )}
              </td>
              {columns.map(({ label, className, cell }) => (
                <td key={label} className={cn('whitespace-nowrap px-1 sm:px-2', className)}>
                  {cell(player)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Connection({ player }: { player: LivePlayer }) {
  return (
    <span className="flex items-center gap-1">
      <Plug className="size-4 rotate-90 text-[#ffb038]" aria-hidden="true" />
      <span className="w-6">
        {player.linkQuality === null ? null : <PingIndicator ping={linkQualityPing(player.linkQuality)} />}
      </span>
    </span>
  );
}

function PlayerName({ player, rule }: { player: LivePlayer; rule: number | null }) {
  const role = roleName(player);

  return (
    <span className="flex min-w-0 items-center gap-2">
      <span className="min-w-0 truncate" style={{ color: playerColor(player, rule) }}>
        {player.name}
      </span>
      {player.isBot ? <Bot className="size-3.5 shrink-0 text-muted-foreground" role="img" aria-label="Bot" /> : null}
      {role === null ? null : (
        <span className="shrink-0 border border-border px-1 font-label text-[11px] text-muted-foreground">{role}</span>
      )}
    </span>
  );
}
