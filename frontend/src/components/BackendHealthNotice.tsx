'use client';

import { AlertTriangle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { isBackendReachable } from '../api';

/**
 * The one thing a visitor has to do before the site can work.
 *
 * The backend is on the tailnet, so a browser that has not joined it cannot
 * reach the API. This asks `/health` on load and watches the answer every second;
 * when the backend becomes reachable again, the page reloads itself so the data
 * that failed while it was away is read again.
 */
export function BackendHealthNotice() {
  const [reachable, setReachable] = useState<boolean | null>(null);
  const wasUnreachable = useRef(false);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;

    async function check() {
      const answer = await isBackendReachable();

      if (cancelled) {
        return;
      }

      setReachable(answer);

      if (answer) {
        if (wasUnreachable.current) {
          window.location.reload();
        }
        return;
      }

      wasUnreachable.current = true;
      timer = window.setTimeout(() => void check(), 1000);
    }

    void check();

    return () => {
      cancelled = true;
      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
    };
  }, []);

  if (reachable !== false) {
    return null;
  }

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="backend-health-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm"
    >
      <div className="mgo-panel w-full max-w-md space-y-4 p-6 text-center">
        <AlertTriangle className="mx-auto size-8 text-destructive" aria-hidden="true" />
        <h2 id="backend-health-title" className="mgo-title text-xl text-white">
          Can't reach the AltMGO server
        </h2>
        <p className="text-base text-foreground/85">
          Connect to the Tailscale network to use this site. Trying again every second…
        </p>
      </div>
    </div>
  );
}
