'use client';

import { useEffect, useState } from 'react';

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * The clock the game prints above every screen, `12-03-2026 17:49`, with the
 * colon blinking out the seconds.
 *
 * It is drawn only in the browser: the reader's own clock is the one the game
 * shows, and a time rendered on the server would be the server's zone and then
 * replaced a moment later.
 */
export function FrameClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 1000);

    return () => window.clearInterval(timer);
  }, []);

  if (now === null) {
    return <span className="mgo-clock text-lg">&nbsp;</span>;
  }

  const date = `${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${now.getFullYear()}`;

  return (
    <time className="mgo-clock text-lg" dateTime={now.toISOString()}>
      {date} {pad(now.getHours())}
      <span className={now.getSeconds() % 2 === 0 ? undefined : 'opacity-0'}>:</span>
      {pad(now.getMinutes())}
    </time>
  );
}
