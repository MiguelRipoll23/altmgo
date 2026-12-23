import type { EventTeam, TeamStatus } from '../lib/eventTeams';
import { TeamCard } from './TeamCard';

/** The groups the teams are read in, those with something happening first. */
const groups: { title: string; statuses: TeamStatus[] }[] = [
  { title: 'In a match', statuses: ['playing', 'matched'] },
  { title: 'Champion', statuses: ['champion'] },
  { title: 'Waiting for a match', statuses: ['searching'] },
  { title: 'Forming', statuses: ['ready', 'full', 'recruiting'] },
  { title: 'Eliminated', statuses: ['eliminated'] },
];

/** The teams of an event, grouped by what they are doing. */
export function TeamBoard({ teams }: { teams: EventTeam[] }) {
  return (
    <div className="space-y-8">
      {groups.map(({ title, statuses }) => {
        const members = teams.filter((team) => statuses.includes(team.status));

        return members.length === 0 ? null : (
          <section key={title} className="space-y-3">
            <h2 className="mgo-label flex items-baseline gap-2 text-base">
              {title}
              <span className="tabular-nums text-muted-foreground">{members.length}</span>
            </h2>
            <div className="grid items-start gap-4 lg:grid-cols-2">
              {members.map((team) => (
                <TeamCard key={team.id} team={team} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
