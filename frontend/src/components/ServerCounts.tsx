'use client';

import { useEffect } from 'react';
import { formatNumber } from './DataDisplay';
import { useApiResource } from './useApiResource';

/** How often the top bar asks the server for its counts again. */
export const CountsRefreshMilliseconds = 30_000;

/** The overview read as far as the top bar needs it: the two counts it shows. */
type CountsFigures = {
  connectedPlayers: number;
  totalGames: number;
};

/**
 * The server's two live counts in the top bar: players online and games, each a
 * stencilled label over a large figure, as the lobby sets its own figures. The
 * figures are read again every thirty seconds while the reader stays on the page,
 * and a refresh keeps the last figures on screen until the new ones arrive, so the
 * bar never flashes empty. Until the first read the figures show a dash.
 */
export function ServerCounts() {
  const { data, reload } = useApiResource<CountsFigures>('/api/overview');

  useEffect(() => {
    const timer = window.setInterval(reload, CountsRefreshMilliseconds);

    return () => window.clearInterval(timer);
  }, [reload]);

  return (
    <div className="flex min-w-0 flex-1 items-stretch">
      <dl className="grid flex-1 grid-cols-2 gap-2 px-2 py-2 sm:gap-3 sm:px-4">
        <Count label="Players online" value={data?.connectedPlayers} />
        <Count label="Games" value={data?.totalGames} />
      </dl>
    </div>
  );
}

function Count({ label, value }: { label: string; value: number | undefined }) {
  return (
    <div className="flex min-w-0 items-center gap-2 border border-border/70 bg-white/[0.035] px-3 py-2 sm:gap-3 sm:px-4">
      <span aria-hidden="true" className="h-7 w-0.5 shrink-0 bg-mgo-teal/70" />
      <div className="min-w-0 flex-1">
        <dt className="mgo-label truncate text-[10px] leading-tight sm:text-xs">{label}</dt>
        <dd className="mt-0.5 font-display text-xl font-extrabold leading-none tabular-nums text-white sm:text-2xl">
          {value === undefined ? '—' : formatNumber(value)}
        </dd>
      </div>
    </div>
  );
}
