import { database } from './database.js';

/** Lobby selector of Survival, as the event subsystem numbers them. */
const SurvivalMode = 4;

/** Lobby selector of Tournament. */
const TournamentMode = 3;

/**
 * How long a member's presence row counts as connected, the game server's own
 * `CharacterPresenceService.StaleAfter`, as the stats and clan queries read it.
 */
const PresenceFreshSeconds = 60;

/** Prefix of the bot teams the game server forms, as `BOTS-01`. */
const BotTeamNamePrefix = 'BOTS-';

/** Match states of the game server's `EventConstants`: paired, then given a room. */
const MatchPairedState = 1;
const MatchAssignedState = 2;

/**
 * Team states a team holds once it has entered: 4 by its players, 9 by the client's
 * automatic formation. A team in 1 is still on the list others may join from.
 */
const EnteredTeamStates = [4, 9];

/** State of a member who has said they are ready. */
const MemberReadyState = 2;

/** Members a team can hold. */
const TeamMemberLimit = 6;

/**
 * What a team is doing right now.
 *
 * The state column alone does not say it: a team keeps the entered state from the moment
 * it enters until its last match is over, so whether it is waiting, has been paired or is
 * playing is in the match it holds, and whether it is out is in the results.
 */
export type EventTeamStatus =
  | 'recruiting'
  | 'full'
  | 'ready'
  | 'searching'
  | 'matched'
  | 'playing'
  | 'eliminated'
  | 'champion';

/** One event team with the roster it holds. */
export type EventTeam = {
  id: number;
  name: string;
  comment: string;
  status: EventTeamStatus;
  /** Whether the game server formed it out of bots. */
  is_bot_team: boolean;
  has_password: boolean;
  lobby_name: string | null;
  consecutive_wins: number;
  paid_reward: number;
  created_at: Date;
  member_limit: number;
  /** The team it is paired with or playing, or nothing between matches. */
  opponent_name: string | null;
  /** The room its match is played in, once it has been given one. */
  game_id: number | null;
  members: { slot: number; character_id: number; name: string; is_ready: boolean; is_leader: boolean }[];
};

type EventTeamRow = Omit<EventTeam, 'status' | 'is_bot_team' | 'member_limit' | 'members'> & {
  state: number;
  owner_character_id: number;
  match_state: number | null;
  is_champion: boolean;
  is_eliminated: boolean;
  members: { slot: number; character_id: number; name: string; state: number }[];
};

function statusOf(team: EventTeamRow): EventTeamStatus {
  if (team.is_champion) {
    return 'champion';
  }

  if (team.match_state === MatchAssignedState) {
    return 'playing';
  }

  if (team.match_state === MatchPairedState) {
    return 'matched';
  }

  if (team.is_eliminated) {
    return 'eliminated';
  }

  if (EnteredTeamStates.includes(team.state)) {
    return 'searching';
  }

  if (team.members.length > 0 && team.members.every((member) => member.state === MemberReadyState)) {
    return 'ready';
  }

  return team.members.length >= TeamMemberLimit ? 'full' : 'recruiting';
}

function toEventTeam(row: EventTeamRow): EventTeam {
  const { state: _, owner_character_id, match_state: __, is_champion, is_eliminated, members, ...team } = row;

  return {
    ...team,
    status: statusOf(row),
    is_bot_team: team.name.startsWith(BotTeamNamePrefix),
    member_limit: TeamMemberLimit,
    members: members.map(({ state, ...member }) => ({
      ...member,
      is_ready: state === MemberReadyState,
      is_leader: member.character_id === owner_character_id,
    })),
  };
}

/**
 * Reads the teams on Survival, newest first.
 *
 * A Survival team is formed here and now and is only removed when its members
 * disconnect from a lobby that is still running, so a lobby that crashed leaves
 * its teams in the table. Only the live ones are listed: a team with a member
 * whose presence is fresh, or a bot team whose live match is against one.
 */
export async function listSurvivalTeams(): Promise<EventTeam[]> {
  const teams = await readTeams(SurvivalMode, null);
  const connected = new Set(await listConnectedTeams(teams.map((team) => team.id)));

  return teams
    .filter((team) => connected.has(team.id) || (team.is_bot_team && connected.has(team.opponent_id ?? 0)))
    .map(({ opponent_id: _, ...team }) => team);
}

/**
 * Reads the teams entered in one Tournament event. All of them are listed, connected or
 * not, because a registration outlives a session by design.
 */
export async function listTournamentTeams(eventIdentifier: number): Promise<EventTeam[]> {
  const teams = await readTeams(TournamentMode, eventIdentifier);

  return teams.map(({ opponent_id: _, ...team }) => team);
}

/** The Tournament the lobby is publishing now, or nothing when there is none. */
export async function findCurrentTournament(): Promise<{ id: number; name: string; team_capacity: number } | undefined> {
  const rows = await database()`
    select id, name, team_capacity
    from event_schedules
    where lobby_subtype = ${TournamentMode}
      and enabled
      and publish_start <= extract(epoch from now())
      and (publish_end = 0 or publish_end > extract(epoch from now()))
    order by id
    limit 1
  `;

  return rows[0] as { id: number; name: string; team_capacity: number } | undefined;
}

/** Which of these teams have a member connected to a lobby. */
async function listConnectedTeams(teamIdentifiers: number[]): Promise<number[]> {
  const rows = await database()`
    select distinct member.team_id
    from event_team_members member
    join character_presence presence on presence.character_id = member.character_id
    where member.team_id = any(${teamIdentifiers}::int[])
      and presence.last_seen >= now() - ${PresenceFreshSeconds} * interval '1 second'
  `;

  return (rows as { team_id: number }[]).map((row) => row.team_id);
}

/** Reads the teams of a mode, or those holding a place in one of its events. */
async function readTeams(
  mode: number,
  eventIdentifier: number | null,
): Promise<(EventTeam & { opponent_id: number | null })[]> {
  const rows = await database()`
    select
      team.id,
      team.name,
      team.comment,
      team.state,
      team.owner_character_id,
      team.password <> '' as has_password,
      lobby.name as lobby_name,
      team.consecutive_wins,
      team.paid_reward,
      team.created_at,
      live_match.state as match_state,
      live_match.game_id,
      opponent.id as opponent_id,
      opponent.name as opponent_name,
      exists (
        select 1 from tournament_brackets bracket where bracket.champion_team_id = team.id
      ) as is_champion,
      exists (
        select 1
        from tournament_results result
        where team.id in (result.first_team_id, result.second_team_id)
          and result.winner_team_id <> team.id
      ) as is_eliminated,
      coalesce(
        (
          select json_agg(
            json_build_object(
              'slot', member.slot,
              'character_id', member.character_id,
              'name', member.name,
              'state', member.state
            ) order by member.slot
          )
          from event_team_members member
          where member.team_id = team.id and member.character_id > 0
        ),
        '[]'::json
      ) as members
    from event_teams team
    left join lobbies lobby on lobby.id = team.lobby_id
    left join lateral (
      select candidate.state, candidate.game_id, candidate.first_team_id, candidate.second_team_id
      from event_matches candidate
      where team.id in (candidate.first_team_id, candidate.second_team_id)
        and candidate.state in (${MatchPairedState}, ${MatchAssignedState})
      order by candidate.id desc
      limit 1
    ) live_match on true
    left join event_teams opponent on opponent.id = case
      when live_match.first_team_id = team.id then live_match.second_team_id
      else live_match.first_team_id
    end
    where case
      when ${eventIdentifier}::int is null then team.match_type = ${mode}
      else team.id in (
        select registration.team_id
        from tournament_registrations registration
        where registration.event_id = ${eventIdentifier}::int
      )
    end
    order by team.created_at desc, team.id desc
  `;

  return (rows as (EventTeamRow & { opponent_id: number | null })[]).map((row) => ({
    ...toEventTeam(row),
    opponent_id: row.opponent_id,
  }));
}
