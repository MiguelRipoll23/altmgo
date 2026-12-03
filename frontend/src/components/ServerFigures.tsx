import { formatNumber } from './DataDisplay';

/**
 * The server's two live figures, drawn as the lobby draws a footer strip: a teal
 * stencilled label over a large figure, side by side on a dark bar with the orange
 * signal mark the Join Game footer starts with.
 */
export function ServerFigures({ online, games }: { online: number; games: number }) {
  return (
    <dl className="mgo-panel flex items-stretch divide-x divide-white/10">
      <div className="flex items-center px-4" aria-hidden="true">
        <span className="flex items-end gap-0.5">
          <span className="h-2 w-1 bg-mgo-orange" />
          <span className="h-3 w-1 bg-mgo-orange" />
          <span className="h-4 w-1 bg-success" />
          <span className="h-5 w-1 bg-success" />
        </span>
      </div>
      <Figure label="Players online" value={online} />
      <Figure label="Games hosted" value={games} />
    </dl>
  );
}

function Figure({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col px-4 py-2 sm:flex-none sm:px-6">
      <dt className="mgo-label text-[11px] sm:text-xs">{label}</dt>
      <dd className="font-display text-3xl font-extrabold leading-tight tabular-nums text-white">
        {formatNumber(value)}
      </dd>
    </div>
  );
}
