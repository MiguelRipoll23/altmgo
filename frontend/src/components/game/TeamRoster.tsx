import { Crown } from 'lucide-react';
import { Fragment } from 'react';
import { characterLevel } from '../../lib/game';
import { TeamLabels, TeamOrder, isTeamRule, teamSide, type TeamSide } from '../../lib/teams';
import { cn } from '../../lib/utils';
import { formatNumber } from '../DataDisplay';
import { PingIndicator } from '../PingIndicator';

/** A human in the room, as the game page reads it. */
export type RosterPlayer = {
  characterId: number;
  name: string;
  experience: number;
  team: number;
  ping: number;
  clan: { id: number; name: string; hasEmblem: boolean } | null;
};

/** A bot the gameplay server seated in the room. */
export type RosterBot = { name: string; team: number | null; experience: number };

type Member =
  | { kind: 'player'; key: string; side: TeamSide; player: RosterPlayer }
  | { kind: 'bot'; key: string; side: TeamSide; bot: RosterBot };

/**
 * The room's members split into their sides, red on the left and blue on the
 * right, as the game's own player list draws them.
 *
 * Both sides are one band of colour each, with a VS between them when both sides
 * are fielded, so the room reads as a match rather than as two lists that happen
 * to be next to each other.
 *
 * Humans and bots sit in the same rows: a bot plays a real `BOT-NN` character and
 * has a level of its own, so it is drawn like anybody else on the server. A
 * free-for-all rule has no sides, so its members are one list.
 */
export function TeamRoster({
  rule,
  hostIdentifier,
  players,
  bots,
}: {
  rule: number;
  hostIdentifier: number;
  players: RosterPlayer[];
  bots: RosterBot[];
}) {
  const members: Member[] = [
    ...players.map((player) => ({
      kind: 'player' as const,
      key: `p${player.characterId}`,
      side: teamSide(player.team),
      player,
    })),
    ...bots.map((bot) => ({
      kind: 'bot' as const,
      key: `b${bot.name}`,
      side: teamSide(bot.team),
      bot,
    })),
  ];

  if (!isTeamRule(rule)) {
    return (
      <TeamBlock
        side="none"
        title="Free for all"
        members={members}
        hostIdentifier={hostIdentifier}
      />
    );
  }

  const sides = TeamOrder.filter(
    (side) => side === 'red' || side === 'blue' || members.some((member) => member.side === side),
  );
  const versus = sides.length === 2 && sides[0] === 'red' && sides[1] === 'blue';

  return (
    <div
      className={cn(
        'grid gap-5',
        versus ? 'md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]' : 'md:grid-cols-2',
      )}
    >
      {sides.map((side, index) => (
        <Fragment key={side}>
          {versus && index === 1 ? <Versus /> : null}
          <TeamBlock
            side={side}
            title={TeamLabels[side]}
            members={members.filter((member) => member.side === side)}
            hostIdentifier={hostIdentifier}
          />
        </Fragment>
      ))}
    </div>
  );
}

/** The mark between the two sides: a hairline that fades out at either end. */
function Versus() {
  return (
    <div
      className="hidden flex-col items-center gap-2 md:flex"
      aria-hidden="true"
    >
      <span className="w-px flex-1 bg-gradient-to-b from-transparent via-white/15 to-white/25" />
      <span className="font-display text-lg font-extrabold uppercase tracking-[0.18em] text-white/40">
        vs
      </span>
      <span className="w-px flex-1 bg-gradient-to-b from-white/25 via-white/15 to-transparent" />
    </div>
  );
}

function TeamBlock({
  side,
  title,
  members,
  hostIdentifier,
}: {
  side: TeamSide;
  title: string;
  members: Member[];
  hostIdentifier: number;
}) {
  return (
    <section className={cn(`mgo-team-${side}`, 'mgo-team-panel flex flex-col')} aria-label={title}>
      <header className="mgo-team-header mgo-cut-small flex items-center justify-between px-4 py-2">
        <h3 className="font-display text-lg font-bold uppercase tracking-[0.12em] text-white">
          {title}
        </h3>
        <span className="font-label text-base tabular-nums text-white/90">
          {formatNumber(members.length)}
        </span>
      </header>

      {members.length === 0 ? (
        <p className="mgo-team-row mt-1 px-4 py-3 text-base text-muted-foreground">
          Nobody on this side yet.
        </p>
      ) : (
        <ul className="mt-1 flex flex-col gap-1">
          {members.map((member) => (
            <MemberRow
              key={member.key}
              member={member}
              isHost={member.kind === 'player' && member.player.characterId === hostIdentifier}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * One row of a side, drawn the same for a human and for a bot: the level, the
 * name, the clan it is in and the connection it is playing on. A bot has no clan
 * and reports no ping, so those read as a clanless player's do and the ping gauge
 * is left off rather than filled with an invented reading.
 */
function MemberRow({ member, isHost }: { member: Member; isHost: boolean }) {
  const name = member.kind === 'player' ? member.player.name : member.bot.name;
  const experience = member.kind === 'player' ? member.player.experience : member.bot.experience;
  const clan = member.kind === 'player' ? member.player.clan : null;
  const ping = member.kind === 'player' ? member.player.ping : null;

  return (
    <li className="mgo-team-row flex min-w-0 items-center gap-3 px-3 py-2">
      <span className="w-12 shrink-0 font-label text-sm uppercase tracking-[0.06em] tabular-nums text-white/65">
        Lv {formatNumber(characterLevel(experience))}
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-lg font-semibold text-white">{name}</span>
          {isHost ? (
            <Crown className="size-4 shrink-0 text-mgo-orange" aria-label="Host" role="img" />
          ) : null}
        </span>
        <span className="block truncate font-label text-xs uppercase tracking-[0.12em] text-white/50">
          {clan === null ? 'No clan' : clan.name}
        </span>
      </span>

      {ping === null ? (
        <span className="w-8 shrink-0" aria-hidden="true" />
      ) : (
        <PingIndicator ping={ping} />
      )}
    </li>
  );
}
