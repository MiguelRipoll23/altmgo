import { teamColor } from '../../lib/live/liveColors';
import type { LiveDestabilizer, LiveGame } from '../../lib/live/liveGameTypes';

/** How far each side of Base is with its SOP destabilizer, red first as the score has them. */
export function LiveDestabilizers({ game }: { game: LiveGame }) {
  if (game.room.destabilizers === null) {
    return null;
  }

  const [blue, red] = game.room.destabilizers;

  return (
    <div
      className="mx-auto mt-0.5 flex w-fit max-w-full flex-wrap justify-center gap-x-4 gap-y-1 bg-black/70 px-2 py-1 text-xs tabular-nums"
    >
      <p className="text-[#ffd257]">SOP destabilizer</p>
      <Side team={1} label="Red" destabilizer={red} game={game} />
      <Side team={0} label="Blue" destabilizer={blue} game={game} />
    </div>
  );
}

function Side({
  team,
  label,
  destabilizer,
  game,
}: {
  team: number;
  label: string;
  destabilizer: LiveDestabilizer;
  game: LiveGame;
}) {
  return (
    <p style={{ color: teamColor(team) }}>
      <span className="sr-only">{label}: </span>
      {describe(destabilizer, game)}
      {destabilizer.isSopDown ? <span className="text-white"> · SOP down</span> : null}
    </p>
  );
}

function describe({ state, holder, secondsLeft }: LiveDestabilizer, game: LiveGame): string {
  switch (state) {
    case 'available':
      return 'ready';
    case 'waiting':
      return 'recharging';
    case 'carried':
      return `with ${game.players.find(({ slot }) => slot === holder)?.name ?? 'a player'}`;
    case 'unearned':
      return secondsLeft === null ? 'not earned' : `${secondsLeft} s to earn`;
  }
}
