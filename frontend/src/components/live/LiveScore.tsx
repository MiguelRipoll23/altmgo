import { sideColor, teamColor } from '../../lib/live/liveColors';
import { padded, ruleInitials } from '../../lib/live/liveFormat';
import type { LiveGame } from '../../lib/live/liveGameTypes';
import { isTeamRule } from '../../lib/teams';
import { LiveDestabilizers } from './LiveDestabilizers';

/**
 * The score at the top of the game's screen: red's number, the clock and blue's. The
 * numbers are what each side has left, which is seconds to hold in Capture and tickets
 * elsewhere.
 */
export function LiveScore({ game }: { game: LiveGame }) {
  const { room, clock } = game;
  const isTeams = room.rule === null || isTeamRule(room.rule);
  const [blue, red] = room.captureClocks.some((seconds) => seconds !== null) ? room.captureClocks : room.tickets;

  return (
    <div className="font-display font-bold leading-none" role="group" aria-label="Score and time left">
      <p className="pb-1 text-center text-xs text-[#ffd257] [text-shadow:0_1px_2px_black]">
        {room.rule === null ? '' : ruleInitials(room.rule)}
      </p>
      <div className="flex justify-center">
        {isTeams ? <Side team={1} label="Red" value={red} /> : null}
        <p className="flex h-8 min-w-24 items-baseline justify-center gap-1.5 pt-1.5 bg-[#7a5a24]/85 px-3 tabular-nums text-[#ffe08a]">
          <span className="sr-only">Time left</span>
          {clock === null ? (
            '–'
          ) : (
            <>
              <span className="text-xl leading-none">{padded(Math.floor(clock.seconds / 60))}</span>
              <span className="text-base leading-none">{padded(clock.seconds % 60)}</span>
            </>
          )}
        </p>
        {isTeams ? <Side team={0} label="Blue" value={blue} /> : null}
      </div>
      {room.dogTags === null ? null : (
        <p className="mx-auto mt-0.5 w-fit bg-black/70 px-2 py-1 text-xs tabular-nums" style={{ color: teamColor(2) }}>
          Dog tags {room.dogTags.collected} / {room.dogTags.needed}
        </p>
      )}
      <LiveDestabilizers game={game} />
    </div>
  );
}

function Side({ team, label, value }: { team: number; label: string; value: number | null }) {
  return (
    <p
      className="flex h-8 w-16 items-center justify-center text-xl tabular-nums sm:w-24"
      style={{ background: sideColor(team), color: teamColor(team) }}
    >
      <span className="sr-only">{label}</span>
      {value === null ? '–' : padded(value)}
    </p>
  );
}
