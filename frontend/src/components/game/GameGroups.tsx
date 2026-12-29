import type { LobbyGroup } from '../../lib/lobbies';
import { formatNumber } from '../DataDisplay';
import { GameCard } from '../GameCard';

/** Games under a heading for the lobby each is in. */
export function GameGroups({ groups }: { groups: LobbyGroup[] }) {
  return (
    <div className="space-y-8">
      {groups.map((group) => (
        <section key={group.name} className="space-y-3">
          <div className="flex items-baseline gap-2">
            <h2 className="text-lg font-extrabold tracking-tight text-foreground">{group.name}</h2>
            <p className="text-base text-muted-foreground tabular-nums">
              {formatNumber(group.games.length)} {group.games.length === 1 ? 'game' : 'games'}
            </p>
          </div>

          <ul className="flex flex-col gap-3">
            {group.games.map((game) => (
              <li key={game.id} className="min-w-0">
                <GameCard game={game} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
