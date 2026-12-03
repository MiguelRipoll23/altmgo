import { Bot } from 'lucide-react';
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
 * The teams of a room on its card: one column per side, each a coloured header
 * and its members' names in the side's colour, as the briefing screen lists them.
 * A free-for-all rule has no sides, so its members are one list.
 */
export function CardTeams({ rule, members }: { rule: number; members: GameMember[] }) {
  if (members.length === 0) {
    return <p className="text-sm text-muted-foreground">Nobody in the room yet.</p>;
  }

  if (!isTeamRule(rule)) {
    return <TeamColumn side="none" label="Players" members={members} />;
  }

  const sides = TeamOrder.map((side) => ({
    side,
    members: members.filter((member) => teamSide(member.team) === side),
  })).filter(({ side, members: list }) => list.length > 0 || side === 'red' || side === 'blue');

  return (
    <div className={cn('grid gap-2', sides.length > 2 ? 'grid-cols-3' : 'grid-cols-2')}>
      {sides.map(({ side, members: list }) => (
        <TeamColumn key={side} side={side} label={TeamLabels[side]} members={list} />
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

function TeamColumn({ side, label, members }: { side: TeamSide; label: string; members: GameMember[] }) {
  const visible = members.slice(0, VisibleMembers);
  const hidden = members.length - visible.length;

  return (
    <div className={cn(SideClasses[side], 'min-w-0')}>
      <p className="flex items-center justify-between border-b-2 border-[var(--team)] pb-0.5 font-label text-[11px] uppercase tracking-[0.14em] text-[var(--team)]">
        <span className="truncate">{label}</span>
        <span className="tabular-nums">{members.length}</span>
      </p>
      {members.length === 0 ? (
        <p className="pt-1 text-sm text-muted-foreground">Empty</p>
      ) : (
        <ul className="pt-1">
          {visible.map((member, index) => (
            <li key={`${member.name}-${index}`} className="flex items-center gap-1.5 text-sm leading-6">
              {member.bot ? (
                <Bot className="size-3 shrink-0 text-muted-foreground" aria-label="Bot" />
              ) : (
                <span className="w-5 shrink-0 text-right font-label text-[11px] tabular-nums text-muted-foreground">
                  {characterLevel(member.experience)}
                </span>
              )}
              <span className={cn('truncate', member.bot ? 'text-white/60' : 'font-semibold text-white')}>
                {member.name}
              </span>
            </li>
          ))}
          {hidden > 0 ? <li className="text-sm text-muted-foreground">+{hidden} more</li> : null}
        </ul>
      )}
    </div>
  );
}
