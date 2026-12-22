import { liveRuleName, padded, roundNumber } from '../../lib/live/liveFormat';
import type { LiveGame, LivePlayer } from '../../lib/live/liveGameTypes';
import { inSideOrder } from '../../lib/live/liveSides';
import { isTeamRule } from '../../lib/teams';
import { LiveInfo, LiveInfoBox } from './LiveInfoBox';
import { LivePlayerTable, type PlayerColumn } from './LivePlayerTable';
import { LiveScore } from './LiveScore';

/** The game's three columns, each headed by its icon and filled out with zeros. */
const Columns: PlayerColumn[] = [
  scoreColumn('Kills', 'kill-bullet', 3, ({ kills }) => kills),
  scoreColumn('Deaths', 'skull', 3, ({ deaths }) => deaths),
  scoreColumn('Score', 'trophy', 4, ({ score }) => score),
];

function scoreColumn(
  label: string,
  icon: string,
  digits: number,
  valueOf: (player: LivePlayer) => number,
): PlayerColumn {
  return {
    label,
    heading: <img src={`/live/icons/${icon}.png`} alt={label} title={label} className="mgo-game-icon mx-auto h-5 w-auto" />,
    className: 'w-0 text-center tabular-nums text-[#ffc04d]',
    cell: (player) => (player.isSpectator ? null : padded(valueOf(player), digits)),
  };
}

/** The round's scores as the game lays them over the round, while they are asked for. */
export function LiveScoreboard({ game }: { game: LiveGame }) {
  const { rule, roundsWon, roundCount } = game.room;
  const [blue, red] = roundsWon;
  const byScore = [...game.players].sort((left, right) => right.score - left.score || right.kills - left.kills);
  const ofAll = (value: number) => (roundCount === null ? padded(value) : `${padded(value)} / ${padded(roundCount)}`);

  return (
    <section
      aria-label="Scoreboard"
      className="absolute inset-0 z-10 overflow-y-auto bg-black/80 pb-14 pt-2"
    >
      <div className="flex flex-wrap items-end justify-center gap-x-6 gap-y-2 px-3 pb-2 lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <span className="hidden lg:block" />
        <LiveScore game={game} />
        <div className="w-64 lg:justify-self-end">
          <p className="text-right font-display text-sm font-semibold text-[#ffc04d]">
            {rule === null ? '' : liveRuleName(rule)}
          </p>
          <LiveInfoBox>
            <LiveInfo label="Round">{ofAll(roundNumber(game.room))}</LiveInfo>
            {rule !== null && !isTeamRule(rule) ? null : (
              <>
                <LiveInfo label="Red">{ofAll(red)}</LiveInfo>
                <LiveInfo label="Blue">{ofAll(blue)}</LiveInfo>
              </>
            )}
          </LiveInfoBox>
        </div>
      </div>
      <LivePlayerTable players={inSideOrder(byScore, rule)} rule={rule} columns={Columns} />
    </section>
  );
}
