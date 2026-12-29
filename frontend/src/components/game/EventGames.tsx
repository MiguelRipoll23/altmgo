'use client';

import { GameEvents, gameEvent, type GameEvent } from '../../lib/gameEvents';
import { groupByLobby } from '../../lib/gameFilters';
import { LoadingBlock } from '../DataDisplay';
import type { Game } from '../GameCard';
import { StatusMessage } from '../StatusMessage';
import { useApiResource, type Resource } from '../useApiResource';
import { GameGroups } from './GameGroups';

const RefreshMilliseconds = 60_000;

type EventGamesResource = Resource<{ games: Game[] }> & { games: Game[] };

/** The games of one event, read again every minute while the page is open. */
export function useEventGames(event: GameEvent): EventGamesResource {
  const resource = useApiResource<{ games: Game[] }>('/api/games', RefreshMilliseconds);

  return {
    ...resource,
    games: (resource.data?.games ?? []).filter((game) => gameEvent(game) === event),
  };
}

/** The games an event is being played in, beside its teams. */
export function EventGames({ event, resource }: { event: GameEvent; resource: EventGamesResource }) {
  const { data, error, games } = resource;

  return (
    <>
      {error === null ? null : <StatusMessage kind="error">{error}</StatusMessage>}

      {data === null ? (
        error === null ? (
          <LoadingBlock centered />
        ) : null
      ) : games.length === 0 ? (
        <p className="text-base text-muted-foreground">
          No {GameEvents[event].label} game is being hosted right now.
        </p>
      ) : (
        <GameGroups groups={groupByLobby(games)} />
      )}
    </>
  );
}
