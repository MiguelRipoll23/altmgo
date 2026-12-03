import { formatNumber } from './DataDisplay';
import type { Game } from './GameCard';

/**
 * The server's live figures, drawn as the lobby draws a footer strip: a teal
 * stencilled label over a large figure, side by side on a dark bar with the orange
 * signal mark the Join Game footer starts with.
 *
 * The connected and hosted counts come from the server; the in-game figures are
 * summed from the same game list the page draws, so they always agree with the
 * cards below. The two totals are left out when an older backend does not send them.
 */
export function ServerFigures({
  online,
  gamesHosted,
  games,
  characters,
  clans,
}: {
  online: number;
  gamesHosted: number;
  games: Game[];
  characters?: number;
  clans?: number;
}) {
  const playing = games.reduce((sum, game) => sum + game.players, 0);
  const bots = games.reduce((sum, game) => sum + countBots(game), 0);
  const openSlots = games.reduce(
    (sum, game) => sum + Math.max(0, game.maximumPlayers - game.players - countBots(game)),
    0,
  );
  const dedicated = games.filter((game) => game.dedicated).length;

  const figures: { label: string; value: number }[] = [
    { label: 'Players online', value: online },
    { label: 'In games', value: playing },
    { label: 'Games hosted', value: gamesHosted },
    { label: 'Dedicated', value: dedicated },
    { label: 'Open slots', value: openSlots },
    { label: 'Bots', value: bots },
  ];

  if (characters !== undefined) {
    figures.push({ label: 'Characters', value: characters });
  }

  if (clans !== undefined) {
    figures.push({ label: 'Clans', value: clans });
  }

  return (
    <div className="mgo-panel flex items-stretch">
      <div className="flex items-center border-r border-white/10 px-4" aria-hidden="true">
        <span className="flex items-end gap-0.5">
          <span className="h-2 w-1 bg-mgo-orange" />
          <span className="h-3 w-1 bg-mgo-orange" />
          <span className="h-4 w-1 bg-success" />
          <span className="h-5 w-1 bg-success" />
        </span>
      </div>
      <dl className="grid flex-1 grid-cols-2 sm:grid-cols-4 xl:grid-cols-8">
        {figures.map((figure) => (
          <Figure key={figure.label} label={figure.label} value={figure.value} />
        ))}
      </dl>
    </div>
  );
}

/** The bots seated in one game. */
function countBots(game: Game): number {
  return (game.members ?? []).filter((member) => member.bot).length;
}

function Figure({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex min-w-0 flex-col border-b border-r border-white/10 px-4 py-2 xl:border-b-0">
      <dt className="mgo-label truncate text-[11px] sm:text-xs">{label}</dt>
      <dd className="font-display text-3xl font-extrabold leading-tight tabular-nums text-white">
        {formatNumber(value)}
      </dd>
    </div>
  );
}
