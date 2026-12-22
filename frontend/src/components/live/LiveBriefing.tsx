import { ChevronsRight } from 'lucide-react';
import { liveRuleName, padded } from '../../lib/live/liveFormat';
import type { LiveGame, LivePlayer } from '../../lib/live/liveGameTypes';
import { inSideOrder } from '../../lib/live/liveSides';
import { mapName } from '../../lib/maps';
import { LiveInfo, LiveInfoBox } from './LiveInfoBox';
import { LivePlayerTable, type PlayerColumn } from './LivePlayerTable';

const Columns: PlayerColumn[] = [
  { label: 'Ready', className: 'w-28 sm:w-48', cell: (player) => <Readiness player={player} /> },
];

/** The game's briefing: what is about to be played, the time left, and who is ready. */
export function LiveBriefing({ game }: { game: LiveGame }) {
  const { room, clock, players } = game;
  const [blue, red] = room.tickets;
  const tickets = Math.max(blue ?? 0, red ?? 0);

  return (
    <section aria-label="Briefing" className="mgo-map-cells border border-border pb-14">
      <div className="grid items-end gap-3 pb-2 pt-3 sm:grid-cols-[1fr_auto_1fr]">
        <h2 className="mgo-game-heading self-center py-0.5 pl-6 font-display text-base font-bold uppercase text-black">
          Briefing
        </h2>

        <div className="mx-auto w-40 text-center font-display font-bold leading-none tabular-nums">
          <p className="bg-[#a8662c]/85 py-1 text-2xl text-[#ffe9a8]">
            <span className="sr-only">Round time</span>
            {room.roundSeconds === null ? (
              '–'
            ) : (
              <>
                {padded(Math.floor(room.roundSeconds / 60))}
                <span className="text-lg">.{padded(room.roundSeconds % 60)}</span>
              </>
            )}
          </p>
          <p className="bg-[#7a4a14]/90 py-1 text-lg text-[#ffc04d]">
            <span className="sr-only">Seconds until the briefing ends</span>
            {clock === null ? '–' : padded(clock.seconds)}
          </p>
        </div>

        <LiveInfoBox className="mx-3 sm:ml-auto sm:w-full sm:max-w-80">
          <LiveInfo label="Rule" isStacked>
            {room.rule === null ? '–' : liveRuleName(room.rule)}
          </LiveInfo>
          <LiveInfo label="Map" isStacked>
            {room.map === null ? '–' : mapName(room.map)}
          </LiveInfo>
          <div className="grid grid-cols-2 divide-x divide-mgo-orange/40">
            <LiveInfo label="Round">{room.roundCount === null ? '–' : padded(room.roundCount)}</LiveInfo>
            <LiveInfo label="Ticket">{tickets === 0 ? '–' : padded(tickets)}</LiveInfo>
          </div>
        </LiveInfoBox>
      </div>

      <LivePlayerTable players={inSideOrder(players, room.rule)} rule={room.rule} columns={Columns} />
    </section>
  );
}

/** Marks a player who is ready; the others are left blank, as spectators are. */
function Readiness({ player }: { player: LivePlayer }) {
  return player.isReady && !player.isSpectator ? (
    <span className="inline-flex items-center text-[#f95944]">
      OK
      <ChevronsRight className="size-5" strokeWidth={3} aria-hidden="true" />
    </span>
  ) : null;
}
