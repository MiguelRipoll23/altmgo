import type { LiveBlow, LiveGame, LiveKill, LivePerson } from '../../lib/live/liveGameTypes';
import { isTeamRule } from '../../lib/teams';
import { weaponName, weaponPicture } from '../../lib/live/liveWeapons';
import type { Logged } from '../../lib/live/useLiveGame';
import { LivePersonName } from './LivePersonName';

/** The game's own icon for each way of going down, and the words for it. */
const Blows: Record<LiveBlow, { icon: string; label: string }> = {
  bullet: { icon: 'kill-bullet', label: 'Body shot' },
  headshot: { icon: 'kill-headshot', label: 'Headshot' },
  blast: { icon: 'kill-blast', label: 'Explosion' },
  knife: { icon: 'kill-knife', label: 'Knife' },
  cqc: { icon: 'kill-cqc', label: 'CQC' },
  stun: { icon: 'kill-knife', label: 'Stun knife' },
  tranquilizer: { icon: 'kill-tranquilizer', label: 'Tranquilizer' },
  sleep: { icon: 'kill-blast', label: 'Sleeping gas' },
  unknown: { icon: 'skull', label: 'Killed' },
};

/** What a blow that did not kill did, drawn after the icon of the blow. */
const Outcomes: Record<LiveKill['outcome'], string> = { kill: 'Killed', stun: 'Stunned', sleep: 'Put to sleep' };

/** Who took down whom, how and with what, newest at the foot. */
export function KillFeed({ lines, game }: { lines: Logged<LiveKill>[]; game: LiveGame }) {
  return (
    <ul className="pointer-events-none flex flex-col items-start gap-1" aria-label="Kill feed" aria-live="off">
      {lines.map((line) => (
        <li key={line.id} className="flex h-8 max-w-full items-center gap-2 bg-black/70 px-2.5 text-sm font-semibold">
          <KillLine kill={line} game={game} />
        </li>
      ))}
    </ul>
  );
}

function KillLine({ kill, game }: { kill: LiveKill; game: LiveGame }) {
  const blow = Blows[kill.blow];
  const weapon = weaponName(kill.weapon);
  const picture = weaponPicture(kill.weapon);
  const isDown = kill.outcome !== 'kill';
  const { rule } = game.room;
  const isFriendlyFire =
    rule !== null && isTeamRule(rule) && kill.victim.team !== null && kill.attacker?.team === kill.victim.team;

  return (
    <>
      {kill.attacker === null ? null : <Person person={kill.attacker} game={game} />}
      <img src={`/live/icons/${blow.icon}.png`} alt={blow.label} title={blow.label} className="h-5 w-auto shrink-0" />
      {picture !== null ? (
        <img src={picture} alt={weapon ?? ''} title={weapon ?? undefined} className="h-5 max-w-16 shrink-0 object-contain" />
      ) : weapon === null ? null : (
        <span className="shrink-0 font-label text-xs text-white/70">{weapon}</span>
      )}
      {isDown ? (
        <img
          src="/live/icons/kill-stun.png"
          alt={Outcomes[kill.outcome]}
          title={Outcomes[kill.outcome]}
          className="h-5 w-auto shrink-0"
        />
      ) : null}
      <Person person={kill.victim} game={game} />
      {isFriendlyFire ? (
        <span className="shrink-0 font-label text-[11px] uppercase text-[#ff5944]">Friendly fire</span>
      ) : null}
    </>
  );
}

function Person({ person, game }: { person: LivePerson; game: LiveGame }) {
  return (
    <span className="min-w-0 truncate">
      <LivePersonName person={person} game={game} />
    </span>
  );
}
