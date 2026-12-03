'use client';

import { useEffect } from 'react';
import { formatNumber } from './DataDisplay';
import { useApiResource } from './useApiResource';

/** How often the ticker asks the server for its counts again. */
export const TickerRefreshMilliseconds = 30_000;

/** The overview read as far as the ticker needs it: the two counts it shows. */
type TickerFigures = {
  connectedPlayers: number;
  totalGames: number;
};

/**
 * The server's counts scrolling right to left across the top bar: players online
 * and games up. The text is written twice in one track so the scroll
 * loops without a gap, and the counts are read again every thirty seconds while
 * the reader stays on the page. A refresh does not blank the ticker, so the text
 * keeps moving while the next figures arrive.
 */
export function ServerTicker() {
  const { data, reload } = useApiResource<TickerFigures>('/api/overview');

  useEffect(() => {
    const timer = window.setInterval(reload, TickerRefreshMilliseconds);

    return () => window.clearInterval(timer);
  }, [reload]);

  if (data === null) {
    return <div className="mgo-ticker flex-1" aria-hidden="true" />;
  }

  const segments = [
    `Players ${formatNumber(data.connectedPlayers)}`,
    `Games ${formatNumber(data.totalGames)}`,
  ];

  return (
    <div className="mgo-ticker flex-1" role="status" aria-label={segments.join(', ')}>
      <div className="mgo-ticker-track" aria-hidden="true">
        {[0, 1].map((copy) => (
          <span key={copy} className="mgo-ticker-copy">
            {segments.map((segment) => (
              <span key={segment} className="mgo-ticker-item">
                {segment}
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}
