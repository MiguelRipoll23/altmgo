import type { Badge } from '../components/ui/badge';
import type { ComponentProps } from 'react';

/** What a team is doing right now, as the backend works it out. */
export type TeamStatus =
  | 'recruiting'
  | 'full'
  | 'ready'
  | 'searching'
  | 'matched'
  | 'playing'
  | 'eliminated'
  | 'champion';

/** One member of a roster. */
export type TeamMember = {
  slot: number;
  character_id: number;
  name: string;
  is_ready: boolean;
  is_leader: boolean;
};

/** One team, with everything its card has to show. */
export type EventTeam = {
  id: number;
  name: string;
  comment: string;
  status: TeamStatus;
  is_bot_team: boolean;
  has_password: boolean;
  lobby_name: string | null;
  consecutive_wins: number;
  paid_reward: number;
  created_at: string;
  member_limit: number;
  opponent_name: string | null;
  game_id: number | null;
  members: TeamMember[];
};

/** How a status is worn on a team's card. */
export const TeamStatusBadges: Record<
  TeamStatus,
  { label: string; variant: ComponentProps<typeof Badge>['variant'] }
> = {
  playing: { label: 'Playing', variant: 'success' },
  matched: { label: 'Match found', variant: 'default' },
  searching: { label: 'Waiting for a match', variant: 'warning' },
  ready: { label: 'Ready', variant: 'default' },
  full: { label: 'Getting ready', variant: 'secondary' },
  recruiting: { label: 'Recruiting', variant: 'secondary' },
  champion: { label: 'Champion', variant: 'success' },
  eliminated: { label: 'Eliminated', variant: 'destructive' },
};

/** Whether players may still join a team. */
export function isOpenTo(team: EventTeam): boolean {
  return (
    (team.status === 'recruiting' || team.status === 'ready') &&
    team.members.length < team.member_limit
  );
}
