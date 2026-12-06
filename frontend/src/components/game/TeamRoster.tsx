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
 * The room's members split into their sides, red then blue, drawn the way the
 * games list draws its team columns: a thin rule in the side's colour under the
 * side's name and its places, then one compact row per member — the level in a
 * narrow column, the name in white — and a dashed row for each place nobody has
 * taken. A free-for-all rule has no sides, so its members are one list.
 *
 * The rows carry what the list's cannot, because this is the page a member is
 * opened on: the clan and its emblem, the host's crown and the member's ping.
 */
export function TeamRoster({
  rule,
  hostIdentifier,
  players,
  bots,
  maximumPlayers,
}: {
  rule: number;
  hostIdentifier: number;
  players: RosterPlayer[];
  bots: RosterBot[];
  maximumPlayers: number;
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
        slots={maximumPlayers}
      />
    );
  }

  const sides = TeamOrder.filter(
    (side) => side === 'red' || side === 'blue' || members.some((member) => member.side === side),
  );

  return (
    <div className="grid gap-x-6 gap-y-5 md:grid-cols-2">
      {sides.map((side) => {
        const list = members.filter((member) => member.side === side);

        return (
          <TeamBlock
            key={side}
            side={side}
            title={TeamLabels[side]}
            members={list}
            hostIdentifier={hostIdentifier}
            // The room's places are split evenly between the two sides, as the
            // games list divides them; a member not yet on a side takes no
            // team's place.
            slots={side === 'red' || side === 'blue' ? Math.ceil(maximumPlayers / 2) : list.length}
          />
        );
      })}
    </div>
  );
}

/** The most open places drawn as rows, so a nearly empty room stays short. */
const MaxEmptySlots = 8;

function TeamBlock({
  side,
  title,
  members,
  hostIdentifier,
  slots,
}: {
  side: TeamSide;
  title: string;
  members: Member[];
  hostIdentifier: number;
  slots: number;
}) {
  const empty = Math.max(0, Math.min(slots, MaxEmptySlots) - members.length);

  return (
    <section className={cn(`mgo-team-${side}`, 'min-w-0')} aria-label={title}>
      <p className="flex items-center justify-between border-b-2 border-[var(--team)] pb-0.5 font-label text-[11px] uppercase tracking-[0.14em] text-[var(--team)]">
        <span className="truncate">{title}</span>
        <span className="tabular-nums">
          {formatNumber(members.length)}
          {slots > members.length ? `/${formatNumber(slots)}` : ''}
        </span>
      </p>

      <ul className="pt-1">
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
        {Array.from({ length: empty }, (_, index) => (
          <li
            key={`empty-${index}`}
            className="flex h-7 items-center gap-2 text-sm text-white/25"
            aria-label="Empty slot"
          >
            <span className="w-6 shrink-0" />
            <span className="h-px flex-1 border-t border-dashed border-white/15" />
          </li>
        ))}
      </ul>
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
 * column. A bot plays a real `BOT-NN` character and so has a level of its own; it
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
    <li className="flex min-w-0 items-center gap-2 leading-7">
      <span className="w-6 shrink-0 text-right font-label text-xs tabular-nums text-muted-foreground">
        {characterLevel(experience)}
      </span>

      {clan === null ? (
        <span
          className="flex size-7 shrink-0 items-center justify-center border border-border/70 bg-black/30 text-muted-foreground/50"
          title="No clan"
        >
          <UserRound className="size-3.5" aria-hidden="true" />
        </span>
      ) : (
        <ClanEmblem
          clanId={clan.id}
          name={clan.name}
          hasEmblem={clan.hasEmblem}
          size="size-7"
        />
      )}

      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white">{name}</span>

      {isHost ? (
        <Crown className="size-3.5 shrink-0 text-mgo-orange" aria-label="Host" role="img" />
      ) : null}

      {clan === null ? null : (
        <span className="hidden max-w-[8rem] shrink-0 truncate font-label text-[11px] uppercase tracking-[0.12em] text-muted-foreground sm:inline">
          {clan.name}
        </span>
      )}

      {ping === null ? null : <PingIndicator ping={ping} />}
    </li>
  );
}
