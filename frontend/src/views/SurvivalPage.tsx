'use client';

import { LoadingBlock, SectionHeading } from '../components/DataDisplay';
import { StatusMessage } from '../components/StatusMessage';
import { TeamBoard } from '../components/TeamBoard';
import { useApiResource } from '../components/useApiResource';
import type { EventTeam } from '../lib/eventTeams';

const RefreshMilliseconds = 10_000;

/**
 * The teams on Survival and what each is doing. The event never closes, so its teams are
 * the whole of it, and they are read again while the page is open.
 */
export function SurvivalPage() {
  const { data, error } = useApiResource<{ teams: EventTeam[] }>('/api/survival', RefreshMilliseconds);

  return (
    <div className="space-y-6">
      <SectionHeading title="Survival" />

      {error === null ? null : <StatusMessage kind="error">{error}</StatusMessage>}

      {data === null ? (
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
