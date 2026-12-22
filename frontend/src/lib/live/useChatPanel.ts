'use client';

import { useEffect, useState } from 'react';
import type { LiveChatLine } from './liveGameTypes';
import type { Logged } from './useLiveGame';

/** How long a chat that opened by itself stays after its last message. */
const AutomaticMilliseconds = 6_000;

/** A message older than this when it arrived is history, which opens nothing. */
const FreshMilliseconds = 3_000;

/** `automatic` is open because somebody spoke, and closes by itself. */
type Visibility = 'hidden' | 'automatic' | 'manual';

/**
 * Whether the chat is on screen: hidden until somebody speaks or it is asked for. Only a
 * chat that opened by itself goes away again by itself.
 */
export function useChatPanel(lines: Logged<LiveChatLine>[]): { isOpen: boolean; toggle: () => void } {
  const [visibility, setVisibility] = useState<Visibility>('hidden');
  const newest = lines.at(-1);

  useEffect(() => {
    const close = () => setVisibility((current) => (current === 'automatic' ? 'hidden' : current));

    if (newest === undefined || newest.age > FreshMilliseconds) {
      close();
      return;
    }

    setVisibility((current) => (current === 'manual' ? current : 'automatic'));
    const timer = window.setTimeout(close, AutomaticMilliseconds);

    return () => window.clearTimeout(timer);
  }, [newest]);

  return {
    isOpen: visibility !== 'hidden',
    toggle: () => setVisibility((current) => (current === 'hidden' ? 'manual' : 'hidden')),
  };
}
