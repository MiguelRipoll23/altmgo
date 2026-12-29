'use client';

import { LoadingBlock, SectionHeading, formatNumber } from '../components/DataDisplay';
import { EventGames, useEventGames } from '../components/game/EventGames';
import { PageTabs } from '../components/PageTabs';
import { StatusMessage } from '../components/StatusMessage';
import { TeamBoard } from '../components/TeamBoard';
import { useApiResource } from '../components/useApiResource';
import type { EventTeam } from '../lib/eventTeams';

const RefreshMilliseconds = 10_000;

const basePath = '/dashboard/survival';

/** Which of the two views of Survival is being read. */
export type SurvivalArea = 'teams' | 'games';

/**
 * Survival: the teams on it and what each is doing, and the games it is played in. The
 * event never closes, so both are read again while the page is open.
 */
export function SurvivalPage({ area }: { area: SurvivalArea }) {
  const { data, error } = useApiResource<{ teams: EventTeam[] }>('/api/survival', RefreshMilliseconds);
  const games = useEventGames('survival');

  return (
    <div className="space-y-6">
      <SectionHeading title="Survival" />

      {error === null || area === 'games' ? null : <StatusMessage kind="error">{error}</StatusMessage>}

      <PageTabs
        label="Sections of Survival"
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
        ]}
      />

      {area === 'games' ? (
        <EventGames event="survival" resource={games} />
      ) : data === null ? (
        error === null ? (
          <LoadingBlock centered />
        ) : null
      ) : data.teams.length === 0 ? (
        <p className="text-base text-muted-foreground">
          Nobody is on Survival right now. A team made in the Survival lobby shows up here.
        </p>
      ) : (
        <TeamBoard teams={data.teams} />
      )}
    </div>
  );
}
