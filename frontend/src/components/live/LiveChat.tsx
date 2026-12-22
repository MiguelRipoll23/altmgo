'use client';

import { useLayoutEffect, useRef } from 'react';
import { NeutralColor, personColor } from '../../lib/live/liveColors';
import type { LiveChatLine, LiveGame } from '../../lib/live/liveGameTypes';
import type { Logged } from '../../lib/live/useLiveGame';
import { LivePersonName } from './LivePersonName';

/** Near enough the foot of the log to go on following it. */
const FollowPixels = 40;

/** The room's chat, to be read and not written to. */
export function LiveChat({ lines, game }: { lines: Logged<LiveChatLine>[]; game: LiveGame }) {
  const listRef = useRef<HTMLUListElement>(null);
  const isFollowingRef = useRef(true);

  useLayoutEffect(() => {
    const list = listRef.current;

    if (list !== null && isFollowingRef.current) {
      list.scrollTop = list.scrollHeight;
    }
  }, [lines]);

  return (
    <section className="border border-border bg-black/80" aria-label="Chat">
      <ul
        ref={listRef}
        tabIndex={0}
        onScroll={({ currentTarget: list }) => {
          isFollowingRef.current = list.scrollHeight - list.scrollTop - list.clientHeight < FollowPixels;
        }}
        className="max-h-40 overflow-y-auto px-3 py-2 text-sm leading-relaxed"
      >
        {lines.length === 0 ? <li className="text-muted-foreground">Nobody has said anything yet.</li> : null}
        {lines.map((line) => (
          <li key={line.id} className="break-words" style={{ color: messageColor(line, game) }}>
            <span className="font-semibold">
              <LivePersonName person={line.speaker} game={game} />
            </span>
            : {line.text}
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * What is said to a side alone is written in that side's colour, and what is said to the
 * whole room in white, as is anything a spectator says.
 */
function messageColor({ channel, speaker }: LiveChatLine, game: LiveGame): string {
  return channel === 'all' ? NeutralColor : personColor(speaker, game);
}
