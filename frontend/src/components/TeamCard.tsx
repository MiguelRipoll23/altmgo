import { Bot, Check, Crown, Flame, Hourglass, Lock, Swords } from 'lucide-react';
import Link from 'next/link';
import { cn } from '../lib/utils';
import { isOpenTo, TeamStatusBadges, type EventTeam, type TeamMember } from '../lib/eventTeams';
import { formatNumber } from './DataDisplay';
import { Badge } from './ui/badge';

/** One seat of a roster: who is in it and whether they are ready. */
function MemberRow({ member }: { member: TeamMember }) {
  return (
    <li className="flex items-center gap-2 bg-black/25 px-3 py-1.5">
      {member.is_ready ? (
        <Check className="size-4 shrink-0 text-success" aria-hidden="true" />
      ) : (
        <Hourglass className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      )}
      <span
        className={cn(
          'min-w-0 truncate',
          member.is_ready ? 'text-foreground' : 'text-muted-foreground',
        )}
      >
        {member.name}
      </span>
      <span className="sr-only">{member.is_ready ? 'ready' : 'not ready yet'}</span>
      {member.is_leader ? (
        <span className="ml-auto shrink-0 text-mgo-orange" title="Leader">
          <Crown className="size-4" aria-hidden="true" />
          <span className="sr-only">leader</span>
        </span>
      ) : null}
    </li>
  );
}

/** Who a team is up against, and the way to the game when there is one to look at. */
function MatchLine({ team }: { team: EventTeam }) {
  if (team.status !== 'playing' && team.status !== 'matched') {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-y border-white/10 bg-black/30 px-4 py-2 text-base">
      <Swords className="size-4 shrink-0 text-mgo-orange" aria-hidden="true" />
      <span className="min-w-0 truncate text-foreground">
        against {team.opponent_name ?? 'a team that has left'}
      </span>
      {team.game_id === null ? null : (
        <Link
          href={`/dashboard/games/${team.game_id}`}
          className="ml-auto font-medium text-mgo-teal hover:text-mgo-orange"
        >
          See the game
        </Link>
      )}
    </div>
  );
}

/**
 * One team: what it is doing, who it is playing, what it has won and who is on it.
 *
 * It draws no controls. A team is formed, entered and changed in the client, and a page
 * that could move one would be a second place to keep it right.
 */
export function TeamCard({ team }: { team: EventTeam }) {
  const status = TeamStatusBadges[team.status];
  const free = isOpenTo(team) ? team.member_limit - team.members.length : 0;

  return (
    <article className="mgo-news-card flex flex-col">
      <header className="flex items-start justify-between gap-3 px-4 pt-4">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <span className="truncate">{team.name}</span>
            {team.has_password ? (
              <span className="shrink-0 text-muted-foreground" title="Password protected">
                <Lock className="size-4" aria-hidden="true" />
                <span className="sr-only">password protected</span>
              </span>
            ) : null}
            {team.is_bot_team ? (
              <span className="shrink-0 text-mgo-teal" title="Team of bots">
                <Bot className="size-4" aria-hidden="true" />
                <span className="sr-only">team of bots</span>
              </span>
            ) : null}
          </h3>
          {team.comment === '' ? null : (
            <p className="break-words text-base text-muted-foreground">{team.comment}</p>
          )}
        </div>
        <Badge variant={status.variant} className="shrink-0">
          {status.label}
        </Badge>
      </header>

      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 pb-3 pt-1 text-base text-muted-foreground">
        <span className="tabular-nums">
          {team.members.length}/{team.member_limit} players
        </span>
        {team.consecutive_wins === 0 ? null : (
          <span className="flex items-center gap-1 text-mgo-orange">
            <Flame className="size-4" aria-hidden="true" />
            {formatNumber(team.consecutive_wins)} {team.consecutive_wins === 1 ? 'win' : 'wins'} in a row
          </span>
        )}
        {team.paid_reward === 0 ? null : <span>{formatNumber(team.paid_reward)} reward points</span>}
        {team.lobby_name === null ? null : <span>{team.lobby_name}</span>}
      </p>

      <MatchLine team={team} />

      <ul className="grid gap-1 p-4 sm:grid-cols-2">
        {team.members.map((member) => (
          <MemberRow key={member.slot} member={member} />
        ))}
        {free === 0 ? null : (
          <li className="border border-dashed border-white/15 px-3 py-1.5 text-muted-foreground">
            {free} {free === 1 ? 'place' : 'places'} free
          </li>
        )}
      </ul>
    </article>
  );
}
