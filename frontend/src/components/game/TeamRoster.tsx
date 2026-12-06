import { Crown, UserRound } from 'lucide-react';
import { characterLevel } from '../../lib/game';
import { TeamLabels, TeamOrder, isTeamRule, teamSide, type TeamSide } from '../../lib/teams';
import { cn } from '../../lib/utils';
import { ClanEmblem } from '../ClanEmblem';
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

/** A bot the gameplay server seated in the room, playing a real `BOT-NN` character. */
export type RosterBot = { name: string; team: number | null; experience: number };

type Member =
  | { kind: 'player'; key: string; side: TeamSide; player: RosterPlayer }
  | { kind: 'bot'; key: string; side: TeamSide; bot: RosterBot };

/**
 * The room's members split into their sides, red then blue, as the game's own
 * player list draws them: a coloured header per team and one row per member,
 * humans before bots. A free-for-all rule has no sides, so its members are one
 * list.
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

  return (
    <div className="grid gap-5 md:grid-cols-2">
      {sides.map((side) => (
        <TeamBlock
          key={side}
          side={side}
          title={TeamLabels[side]}
          members={members.filter((member) => member.side === side)}
          hostIdentifier={hostIdentifier}
        />
      ))}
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
    <section className={cn(`mgo-team-${side}`, 'flex flex-col')} aria-label={title}>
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
          {members.map((member) =>
            member.kind === 'player' ? (
              <PlayerRow
                key={member.key}
                player={member.player}
                isHost={member.player.characterId === hostIdentifier}
              />
            ) : (
              <BotRow key={member.key} bot={member.bot} />
            ),
          )}
        </ul>
      )}
    </section>
  );
}

function PlayerRow({ player, isHost }: { player: RosterPlayer; isHost: boolean }) {
  return (
    <MemberRow
      name={player.name}
      experience={player.experience}
      clan={player.clan}
      ping={player.ping}
      isHost={isHost}
    />
  );
}

/**
 * A bot, drawn by the same row a player is: the same emblem box, name and level
 * line. A bot plays a real `BOT-NN` character and so has a level of its own; it
 * has no clan and reports no ping, which read as a clanless player's do.
 */
function BotRow({ bot }: { bot: RosterBot }) {
  return (
    <MemberRow
      name={bot.name}
      experience={bot.experience}
      clan={null}
      ping={null}
      isHost={false}
    />
  );
}

/** One member of a side, drawn identically whether it is a person or a bot. */
function MemberRow({
  name,
  experience,
  clan,
  ping,
  isHost,
}: {
  name: string;
  experience: number;
  clan: RosterPlayer['clan'];
  ping: number | null;
  isHost: boolean;
}) {
  return (
    <li className="mgo-team-row flex min-w-0 items-center gap-3 px-3 py-2">
      {clan === null ? (
        <span
          className="flex size-9 shrink-0 items-center justify-center border border-border bg-black/30 text-muted-foreground/60"
          title="No clan"
        >
          <UserRound className="size-4" aria-hidden="true" />
        </span>
      ) : (
        <ClanEmblem
          clanId={clan.id}
          name={clan.name}
          hasEmblem={clan.hasEmblem}
          size="size-9"
        />
      )}

      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-lg font-semibold text-white">{name}</span>
          {isHost ? (
            <Crown className="size-4 shrink-0 text-mgo-orange" aria-label="Host" role="img" />
          ) : null}
        </span>
        <span className="block truncate font-label text-sm uppercase tracking-[0.12em] text-muted-foreground">
          Lv {formatNumber(characterLevel(experience))}
          {clan === null ? '' : ` · ${clan.name}`}
        </span>
      </span>

      {ping === null ? null : <PingIndicator ping={ping} />}
    </li>
  );
}
