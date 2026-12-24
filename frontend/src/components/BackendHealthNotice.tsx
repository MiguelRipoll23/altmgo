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
      role="alert"
      className="sticky top-0 z-50 flex flex-wrap items-center justify-center gap-3 border-b border-destructive/40 bg-destructive/10 px-4 py-2.5 text-center text-sm font-medium text-destructive backdrop-blur"
    >
      <AlertTriangle className="size-4 shrink-0" />
      <p>
        Can't reach the AltMGO server. Connect to the Tailscale network. Trying again every second…
      </p>
    </div>
  );
}
