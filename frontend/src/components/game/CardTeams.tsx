import { characterLevel } from '../../lib/game';
import { TeamLabels, TeamOrder, isTeamRule, teamSide, type TeamSide } from '../../lib/teams';
import { cn } from '../../lib/utils';

/** One member of a room as the games list sends it. */
export type GameMember = {
  name: string;
  team: number | null;
  bot: boolean;
  experience: number;
};

/**
 * The teams of a room on its card: red on the left, blue on the right, each a
 * solid coloured header over the names of its members, as the game's own briefing
 * screen draws the two sides.
 *
 * Every member is drawn the same way. A bot is a `game_players` row playing a real
 * `BOT-NN` character, so it is listed with its level exactly as a player is: a
 * reader deciding whether to join reads who is in the room, and which rows a
 * machine fills is not a second kind of member.
 *
 * A free-for-all rule has no sides, so its members are one list.
 */
export function CardTeams({
  rule,
  members,
  maximumPlayers,
}: {
  rule: number;
  members: GameMember[];
  maximumPlayers: number;
}) {
  if (!isTeamRule(rule)) {
    return <TeamColumn side="none" label="Players" members={members} slots={maximumPlayers} />;
  }

  const sides = TeamOrder.map((side) => ({
    side,
    members: members.filter((member) => teamSide(member.team) === side),
  })).filter(({ side, members: list }) => list.length > 0 || side === 'red' || side === 'blue');

  return (
    <div className={cn('grid gap-2', sides.length > 2 ? 'grid-cols-3' : 'grid-cols-2')}>
      {sides.map(({ side, members: list }) => (
        <TeamColumn
          key={side}
          side={side}
          label={TeamLabels[side]}
          members={list}
          // The room's places are split evenly between the two sides; a member
          // not yet on a side takes no team's place.
          slots={side === 'red' || side === 'blue' ? Math.ceil(maximumPlayers / 2) : list.length}
        />
      ))}
    </div>
  );
}

const SideClasses: Record<TeamSide, string> = {
  red: 'mgo-team-red',
  blue: 'mgo-team-blue',
  orange: 'mgo-team-orange',
  none: 'mgo-team-none',
};

/** How many names a column shows before it says how many more there are. */
const VisibleMembers = 8;

function TeamColumn({
  side,
  label,
  members,
  slots,
}: {
  side: TeamSide;
  label: string;
  members: GameMember[];
  slots: number;
}) {
  const visible = members.slice(0, VisibleMembers);
  const hidden = members.length - visible.length;
  // Open places are drawn as empty rows, up to the same number of rows a full
  // column shows, so every column of a card is the same height.
  const empty = Math.max(0, Math.min(slots, VisibleMembers) - visible.length);

  return (
    <div className={cn(SideClasses[side], 'mgo-team-panel min-w-0')}>
      <p className="mgo-team-header flex items-center justify-between gap-2 px-2.5 py-1 font-label text-[11px] uppercase tracking-[0.14em] text-white">
        <span className="truncate">{label}</span>
        <span className="tabular-nums text-white/90">
          {members.length}
          {slots > members.length ? `/${slots}` : ''}
        </span>
      </p>
      <ul className="py-1">
        {visible.map((member, index) => (
          <li
            key={`${member.name}-${index}`}
            className="flex items-center gap-2 px-2.5 text-sm leading-6"
          >
            <span className="w-9 shrink-0 font-label text-[11px] uppercase tracking-[0.04em] tabular-nums text-white/55">
              Lv {characterLevel(member.experience)}
            </span>
            <span className="truncate font-semibold text-white">{member.name}</span>
          </li>
        ))}
        {Array.from({ length: empty }, (_, index) => (
          <li
            key={`empty-${index}`}
            className="flex h-6 items-center gap-2 px-2.5 text-sm text-white/25"
            aria-label="Empty slot"
          >
            <span className="w-9 shrink-0" />
            <span className="h-px flex-1 border-t border-dashed border-white/15" />
          </li>
        ))}
        {hidden > 0 ? (
          <li className="px-2.5 text-sm leading-6 text-white/45">+{hidden} more</li>
        ) : null}
      </ul>
    </div>
  );
}
