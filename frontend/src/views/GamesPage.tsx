'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { LoadingBlock, SectionHeading, formatNumber } from '../components/DataDisplay';
import { GameFilterBar } from '../components/game/GameFilterBar';
import { GameGroups } from '../components/game/GameGroups';
import type { Game } from '../components/GameCard';
import { StatusMessage } from '../components/StatusMessage';
import { useApiResource } from '../components/useApiResource';
import { GameEvents, gameEvent, type GameEvent } from '../lib/gameEvents';
import { filterGames, groupByLobby, readFilters, writeFilters } from '../lib/gameFilters';

/** A host rewrites its game on a heartbeat, so a list read less often than this goes stale. */
const RefreshMilliseconds = 60_000;

/** How long the filters rest before the address is written, so typing is not one write a key. */
const AddressDelayMilliseconds = 300;

/**
 * The games that are up right now, grouped by the lobby each is in, with the filters over
 * them. Survival and Tournament games are paired by the server rather than joined from a
 * list, so they are read on their event's own page and only linked from here.
 *
 * The filters are kept in the address: a filtered list can be shared, and coming back from
 * a game finds the list as it was left.
 */
export function GamesPage() {
  const { data, error, loading, reload } = useApiResource<{ games: Game[] }>(
    '/api/games',
    RefreshMilliseconds,
  );
  // The lobbies come from the server so that a quiet one can be picked too. When this read
  // fails the filter still offers the lobbies the games name.
  const lobbies = useApiResource<{ lobbies: string[] }>('/api/lobbies', RefreshMilliseconds);

  const parameters = useSearchParams();
  const [filters, setFilters] = useState(() => readFilters(new URLSearchParams(parameters)));

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const query = writeFilters(filters);
      const address = query === '' ? window.location.pathname : `?${query}`;

      if (window.location.search !== (query === '' ? '' : `?${query}`)) {
        window.history.replaceState(null, '', address);
      }
    }, AddressDelayMilliseconds);

    return () => window.clearTimeout(timer);
  }, [filters]);

  const games = useMemo(
    () => (data?.games ?? []).filter((game) => gameEvent(game) === null),
    [data],
  );
  const filtered = useMemo(() => filterGames(games, filters), [games, filters]);
  const groups = useMemo(() => groupByLobby(filtered, filters.order), [filtered, filters.order]);

  return (
    <div className="space-y-6">
      <SectionHeading title="Games" />

      {error === null ? null : <StatusMessage kind="error">{error}</StatusMessage>}

      {data === null ? (
        error === null ? (
          <LoadingBlock centered />
        ) : null
      ) : (
        <>
          <GameFilterBar
            games={games}
            lobbies={lobbies.data?.lobbies ?? []}
            filters={filters}
            shown={filtered.length}
            loading={loading}
            onChange={setFilters}
            onRefresh={reload}
          />

          <EventGameLinks games={data.games} />

          {groups.length === 0 ? (
            <p className="text-base text-muted-foreground">
              {games.length === 0
                ? 'No game is being hosted right now.'
                : 'No game matches these filters.'}
            </p>
          ) : (
            <GameGroups groups={groups} />
          )}
        </>
      )}
    </div>
  );
}

/** Where the event games went, for each event that has one up. */
function EventGameLinks({ games }: { games: Game[] }) {
  const events = (Object.keys(GameEvents) as GameEvent[])
    .map((event) => ({
      ...GameEvents[event],
      count: games.filter((game) => gameEvent(game) === event).length,
    }))
    .filter((event) => event.count > 0);

  if (events.length === 0) {
    return null;
  }

  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-base text-muted-foreground">
      <span>Event games:</span>
      {events.map((event) => (
        <Link
          key={event.gamesPath}
          href={event.gamesPath}
          className="font-medium text-mgo-teal hover:text-mgo-orange"
        >
          {event.label} ({formatNumber(event.count)})
        </Link>
      ))}
    </p>
  );
}
