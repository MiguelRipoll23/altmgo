'use client';

import { useEffect } from 'react';
import { Gamepad2, RefreshCw, Users } from 'lucide-react';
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
      <dl className="flex min-w-0 items-center gap-5 px-4">
        <Count icon={Users} label="Players online" value={data?.connectedPlayers} />
        <Count icon={Gamepad2} label="Games" value={data?.totalGames} />
      </dl>
      <div className="ml-auto flex items-center gap-2 border-l border-white/10 px-4 text-xs text-muted-foreground">
        <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
        <span className="hidden sm:inline">Live · 30s refresh</span>
        <button
          type="button"
          onClick={reload}
          className="ml-1 inline-flex size-8 items-center justify-center text-muted-foreground transition hover:bg-white/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Refresh server counts"
          title="Refresh server counts"
        >
          <RefreshCw className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function Count({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Users;
  label: string;
  value: number | undefined;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2 py-1.5">
      <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
      <dt className="mgo-label truncate text-[11px] sm:text-xs">{label}</dt>
      <dd className="font-display text-xl font-extrabold leading-none tabular-nums text-white sm:text-2xl">
        {value === undefined ? '—' : formatNumber(value)}
      </dd>
    </div>
  );
}
