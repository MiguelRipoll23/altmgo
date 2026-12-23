'use client';

import { useCallback, useEffect, useState } from 'react';
import { ApiError, apiRequest, describeError } from '../api';

/** What a page that loads something needs to know about it. */
export type Resource<T> = {
  data: T | null;
  error: string | null;
  loading: boolean;
  /** Reads the resource again, for a refresh button. */
  reload: () => void;
};

/**
 * Loads one resource from the API and tracks its state.
 *
 * A session the backend no longer accepts is not an error to report here: the
 * browser is sent to sign out, which clears the cookie and ends at the front door.
 *
 * @param refreshMilliseconds How often to read it again while the page is on screen, or
 * nothing to read it once.
 */
export function useApiResource<T>(path: string | null, refreshMilliseconds?: number): Resource<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(path !== null);
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => setNonce((value) => value + 1), []);

  useEffect(() => {
    if (path === null) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    void apiRequest<T>(path)
      .then((payload) => {
        if (!cancelled) {
          setData(payload);
        }
      })
      .catch((caught: unknown) => {
        if (cancelled) {
          return;
        }

        // A 401 is the session ending rather than a page with nothing to show.
        if (caught instanceof ApiError && caught.status === 401) {
          window.location.assign('/signout');
          return;
        }

        setError(describeError(caught));
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [path, nonce]);

  useEffect(() => {
    if (refreshMilliseconds === undefined) {
      return;
    }

    const timer = window.setInterval(() => {
      if (!document.hidden) {
        reload();
      }
    }, refreshMilliseconds);

    return () => window.clearInterval(timer);
  }, [refreshMilliseconds, reload]);

  return { data, error, loading, reload };
}
