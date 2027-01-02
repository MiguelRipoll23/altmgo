'use client';

import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';
import { StatusMessage } from './StatusMessage';

type TurnstileApi = {
  render: (container: HTMLElement, options: {
    sitekey: string;
    size: 'compact' | 'flexible';
    theme: 'dark';
    'response-field': false;
    callback: (token: string) => void;
    'expired-callback': () => void;
    'error-callback': () => boolean;
  }) => string;
  remove: (widgetId: string) => void;
};

const scriptLoadError = 'Verification could not load. Reload the page to try again.';

function getTurnstile() {
  return (window as Window & { turnstile?: TurnstileApi }).turnstile;
}

export function TurnstileChallenge({
  siteKey,
  onTokenChange,
}: {
  siteKey: string;
  onTokenChange: (token: string | null) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleScriptLoad() {
    if (getTurnstile()) {
      setScriptReady(true);
    } else {
      setError(scriptLoadError);
    }
  }

  useEffect(() => {
    if (!scriptReady || !container.current) {
      return;
    }

    const element = container.current;
    const turnstile = getTurnstile();
    if (!turnstile) {
      return;
    }

    let active = true;
    let widgetId: string | undefined;
    try {
      widgetId = turnstile.render(element, {
        sitekey: siteKey,
        size: element.clientWidth < 300 ? 'compact' : 'flexible',
        theme: 'dark',
        'response-field': false,
        callback: (token) => {
          if (active) {
            setError(null);
            onTokenChange(token);
          }
        },
        'expired-callback': () => {
          if (active) {
            onTokenChange(null);
          }
        },
        'error-callback': () => {
          if (active) {
            onTokenChange(null);
            setError('Verification failed. Wait for it to retry or reload the page.');
          }

          return true;
        },
      });
    } catch {
      setError('Verification could not start. Reload the page to try again.');
    }

    return () => {
      active = false;
      if (widgetId !== undefined) {
        turnstile.remove(widgetId);
      }
    };
  }, [scriptReady, siteKey, onTokenChange]);

  return (
    <div className="space-y-2">
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onLoad={handleScriptLoad}
        onReady={handleScriptLoad}
        onError={() => setError(scriptLoadError)}
      />
      <div ref={container} />
      {error && <StatusMessage kind="error">{error}</StatusMessage>}
    </div>
  );
}
