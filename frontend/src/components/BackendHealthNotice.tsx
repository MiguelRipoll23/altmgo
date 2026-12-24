'use client';

import { AlertTriangle } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { isBackendReachable } from '../api';

/**
 * Keeps the page out of reach until the backend answers.
 *
 * The backend is on the tailnet, so a browser that has not joined it cannot
 * reach the API. This asks `/health` on load and, while the answer is no, draws
 * only a modal in the center of the screen and does not render the page at all.
 * Removing the page removes its password field, so the browser's password
 * autofill cannot draw itself over the modal. The check repeats every second and
 * the page appears as soon as the backend answers.
 */
export function BackendHealthNotice({ children }: { children: ReactNode }) {
  const [reachable, setReachable] = useState<boolean | null>(null);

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
        return;
      }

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
    return <>{children}</>;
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
          Unable to connect
        </h2>
        <p className="text-base text-foreground/85">
          Connection to the server failed.
          <br />
          Verify you are connected to the Tailscale network and try again
        </p>
      </div>
    </div>
  );
}
