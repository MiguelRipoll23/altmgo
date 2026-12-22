import { plateColor, playerColor } from '../../lib/live/liveColors';
import type { LiveActor, LiveGame, LivePlayer } from '../../lib/live/liveGameTypes';
import { inSideOrder } from '../../lib/live/liveSides';
import { BoxPicture, weaponName, weaponPicture } from '../../lib/live/liveWeapons';
import { cn } from '../../lib/utils';
import { LiveVitals } from './LiveVitals';

/** Everybody in the round as the game's name plates, with what each of them holds. */
export function LivePlayerList({
  game,
  followed,
  onFollow,
}: {
  game: LiveGame;
  followed: number | null;
  onFollow: (slot: number | null) => void;
}) {
  const { rule } = game.room;

  return (
    <ul className="space-y-0.5" aria-label="Players">
      {inSideOrder(game.players, rule).map((player) => (
        <li key={player.slot}>
          <PlayerPlate
            player={player}
            actor={game.actors.find((actor) => actor.slot === player.slot) ?? null}
            rule={rule}
            isFollowed={player.slot === followed}
            onFollow={() => onFollow(player.slot === followed ? null : player.slot)}
          />
        </li>
      ))}
    </ul>
  );
}

function PlayerPlate({
  player,
  actor,
  rule,
  isFollowed,
  onFollow,
}: {
  player: LivePlayer;
  actor: LiveActor | null;
  rule: number | null;
  isFollowed: boolean;
  onFollow: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onFollow}
      disabled={actor === null}
      aria-pressed={isFollowed}
      title={actor === null ? undefined : isFollowed ? 'Stop following' : `${actor.state}. Click to follow on the map`}
      style={{ background: plateColor(player, rule) }}
      className={cn(
        'block w-full border border-mgo-orange/40 px-1.5 pb-1 pt-0.5 text-left',
        actor === null ? '' : 'cursor-pointer hover:border-mgo-orange',
        isFollowed && 'border-white hover:border-white',
        actor?.isAlive === false && 'opacity-45',
      )}
    >
      <span className="flex h-5 items-center justify-between gap-2">
        <span
          className="min-w-0 truncate font-display text-xs font-semibold"
          style={{ color: playerColor(player, rule) }}
        >
          {player.name}
        </span>
        {actor === null ? null : <Weapon actor={actor} />}
      </span>
      {actor === null ? null : <LiveVitals health={actor.health} stamina={actor.stamina} />}
    </button>
  );
}

function Weapon({ actor }: { actor: LiveActor }) {
  const picture = actor.isBoxed ? BoxPicture : weaponPicture(actor.weapon);
  const name = actor.isBoxed ? 'Cardboard box' : weaponName(actor.weapon);
  const isAway = actor.isHolstered && !actor.isBoxed;

  if (picture === null) {
    return <span className="max-w-20 shrink-0 truncate font-label text-[11px] text-white/60">{name}</span>;
  }

  return (
    <img
      src={picture}
      alt={name === null ? '' : isAway ? `${name} (put away)` : name}
      className={cn(
        'h-4 max-w-14 shrink-0 object-contain',
        actor.isFiring ? 'opacity-100' : isAway ? 'opacity-25' : 'opacity-70',
      )}
    />
  );
}
