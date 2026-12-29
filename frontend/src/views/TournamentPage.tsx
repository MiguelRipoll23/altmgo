'use client';

import { Crown, Swords, Trophy } from 'lucide-react';
import { LoadingBlock, Panel, SectionHeading, formatDate, formatNumber } from '../components/DataDisplay';
import { EventGames, useEventGames } from '../components/game/EventGames';
import { PageTabs } from '../components/PageTabs';
import { StatusMessage } from '../components/StatusMessage';
import { TeamBoard } from '../components/TeamBoard';
import { useApiResource } from '../components/useApiResource';
import { Badge } from '../components/ui/badge';
import type { EventTeam } from '../lib/eventTeams';

const RefreshMilliseconds = 10_000;

/** A player who holds a place and has no team yet. */
type WaitingPlayer = { character_id: number; character_name: string; reserved_at: string };

type Fixture = {
  id: number;
  round_index: number;
  first_team_name: string | null;
  second_team_name: string | null;
  winner_team_id: number;
  first_team_id: number;
  second_team_id: number;
  reported_at: string;
};

type Bracket = {
  current_round: number;
  champion_team_name: string | null;
  seeds: { seed_index: number; team_name: string | null }[];
};

type Tournament = {
  tournament: { id: number; name: string; team_capacity: number } | null;
  teams: EventTeam[];
  waiting: WaitingPlayer[];
  bracket: Bracket | null;
  fixtures: Fixture[];
};

/** Which of the four views of the tournament is being read. */
export type TournamentArea = 'teams' | 'games' | 'bracket' | 'fixtures';

const basePath = '/dashboard/tournament';

/**
 * The Tournament: the teams entered in it, how the bracket was drawn and what has been
 * played. It is always open, so the section opens on it rather than on a list of events.
 *
 * The four views have an address each, so any of them can be linked to.
 */
export function TournamentPage({ area }: { area: TournamentArea }) {
  const { data, error } = useApiResource<Tournament>('/api/tournament', RefreshMilliseconds);
  const games = useEventGames('tournament');

  return (
    <div className="space-y-6">
      <SectionHeading title="Tournament" />

      {error === null || area === 'games' ? null : <StatusMessage kind="error">{error}</StatusMessage>}

      <PageTabs
        label="Sections of the tournament"
        tabs={[
          {
            to: basePath,
            label: 'Teams',
            badge: data === null ? undefined : formatNumber(data.teams.length),
          },
          {
            to: `${basePath}/games`,
            label: 'Games',
            badge: games.data === null ? undefined : formatNumber(games.games.length),
          },
          { to: `${basePath}/bracket`, label: 'Bracket' },
          {
            to: `${basePath}/fixtures`,
            label: 'Fixtures',
            badge: data === null ? undefined : formatNumber(data.fixtures.length),
          },
        ]}
      />

      {area === 'games' ? (
        <EventGames event="tournament" resource={games} />
      ) : data === null ? (
        error === null ? (
          <LoadingBlock centered />
        ) : null
      ) : area === 'teams' ? (
        <Teams data={data} />
      ) : area === 'bracket' ? (
        <BracketPanel bracket={data.bracket} />
      ) : (
        <Fixtures reported={data.fixtures} />
      )}
    </div>
  );
}

/** The teams in the field, and the players the server has yet to put in one. */
function Teams({ data }: { data: Tournament }) {
  if (data.teams.length === 0 && data.waiting.length === 0) {
    return (
      <p className="text-base text-muted-foreground">
        Nobody has entered yet. Teams and players who register in the Tournament lobby show up here.
      </p>
    );
  }

  return (
    <div className="space-y-8">
      {data.tournament === null ? null : (
        <p className="text-base text-muted-foreground">
          {data.teams.length} of {data.tournament.team_capacity} teams entered
        </p>
      )}

      <TeamBoard teams={data.teams} />

      {data.waiting.length === 0 ? null : (
        <section className="space-y-3">
          <h2 className="mgo-label flex items-baseline gap-2 text-base">
            Players waiting for a team
            <span className="tabular-nums text-muted-foreground">{data.waiting.length}</span>
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {data.waiting.map((player) => (
              <li key={player.character_id} className="mgo-news-card px-4 py-2.5">
                <p className="truncate font-medium text-foreground">{player.character_name}</p>
                <p className="text-base text-muted-foreground">since {formatDate(player.reserved_at)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** The draw, and how far the tournament has gone. */
function BracketPanel({ bracket }: { bracket: Bracket | null }) {
  return (
    <Panel>
      {bracket === null ? (
        <p className="text-base text-muted-foreground">
          The bracket is drawn once the teams are in.
        </p>
      ) : (
        <>
          <p className="mb-4 flex flex-wrap items-center gap-2 text-base text-muted-foreground">
            <Trophy className="size-4 shrink-0" />
            Round {bracket.current_round}
            {bracket.champion_team_name === null ? null : (
              <Badge variant="success">
                <Crown className="size-3" />
                {bracket.champion_team_name}
              </Badge>
            )}
          </p>

          {bracket.seeds.length === 0 ? (
            <p className="text-base text-muted-foreground">The bracket has no seeds.</p>
          ) : (
            <ol className="grid gap-2 sm:grid-cols-2">
              {bracket.seeds.map((seed) => (
                <li
                  key={seed.seed_index}
                  className="mgo-news-card flex items-center gap-3 rounded-lg px-4 py-2.5"
                >
                  <span className="w-6 shrink-0 text-right text-base tabular-nums text-muted-foreground">
                    {seed.seed_index + 1}
                  </span>
                  <span className="font-medium text-foreground">
                    {seed.team_name ?? 'To be decided'}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </Panel>
  );
}

/**
 * The matches that have been played, most recently reported first.
 *
 * A fixture is reported the moment it finishes, so the order they arrived in is the
 * order they were played, and a reader asking "what happened last" reads the top row
 * rather than the bottom.
 */
function Fixtures({ reported }: { reported: Fixture[] }) {
  const fixtures = [...reported].sort(
    (left, right) => new Date(right.reported_at).getTime() - new Date(left.reported_at).getTime(),
  );

  if (fixtures.length === 0) {
    return (
      <Panel>
        <p className="text-base text-muted-foreground">No match has been played yet.</p>
      </Panel>
    );
  }

  return (
    <Panel>
      <div className="grid gap-3 sm:grid-cols-2">
        {fixtures.map((fixture) => {
          const first = fixture.winner_team_id === fixture.first_team_id;
          const winner = first ? fixture.first_team_name : fixture.second_team_name;

          return (
            <div
              key={fixture.id}
              className="mgo-news-card rounded-lg px-4 py-3"
            >
              <p className="text-base uppercase tracking-widest text-muted-foreground">
                Round {fixture.round_index + 1}
              </p>

              <p className="mt-2 flex items-center gap-2 text-base">
                <Swords className="size-3.5 shrink-0 text-muted-foreground" />
                <span className={first ? 'font-semibold text-foreground' : 'text-muted-foreground'}>
                  {fixture.first_team_name ?? 'To be decided'}
                </span>
                <span className="text-muted-foreground">vs</span>
                <span className={first ? 'text-muted-foreground' : 'font-semibold text-foreground'}>
                  {fixture.second_team_name ?? 'To be decided'}
                </span>
              </p>

              <p className="mt-1 text-base text-muted-foreground">
                {winner === null ? 'No winner reported' : `${winner} won`} ·{' '}
                {formatDate(fixture.reported_at)}
              </p>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
