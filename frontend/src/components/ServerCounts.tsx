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
 * The server's two live counts in the top bar: players online and games up, each a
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
    <div className="flex min-w-0 flex-1 items-stretch bg-[#0b1011]">
      <dl className="grid flex-1 grid-cols-2 divide-x divide-white/10">
        <Count label="Players online" value={data?.connectedPlayers} />
        <Count label="Games up" value={data?.totalGames} />
      </dl>

      <p className="hidden shrink-0 items-center border-l border-white/10 px-4 font-label text-[11px] uppercase tracking-[0.14em] text-[rgba(236,222,208,0.5)] md:flex">
        Updates every 30s
      </p>
    </div>
  );
}

function Count({ label, value }: { label: string; value: number | undefined }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-3 px-4 py-1.5">
      <dt className="mgo-label truncate text-[11px] sm:text-xs">{label}</dt>
      <dd className="font-display text-2xl font-extrabold leading-none tabular-nums text-white">
        {value === undefined ? '—' : formatNumber(value)}
      </dd>
    </div>
  );
}
