'use client';

import { useEffect, useState } from 'react';
import { ApiError, apiRequest, apiStream, describeError } from '../../api';
import type { LiveChatLine, LiveGame, LiveKill, LiveMessage, LiveNotice } from './liveGameTypes';

/** How long a line stays in the kill feed, and how many are shown at once. */
const FeedMilliseconds = 9_000;
const FeedLines = 7;

/** How long an objective message stays across the screen, and how many are shown at once. */
const NoticeMilliseconds = 5_000;
const NoticeLines = 2;

/** Chat lines kept to scroll back through. */
const ChatLines = 200;

const RetryMilliseconds = 3_000;

/** Answers that will not change by asking again. */
const FinalStatuses = new Set([400, 401, 403, 404, 409]);

/** A line of a log, numbered as it arrived, with how old it already was then. */
export type Logged<T> = T & { id: number; age: number };

export type LiveGameState = {
  game: LiveGame;
  /** The kill feed, newest last. */
  feed: Logged<LiveKill>[];
  /** What was just done with the objective, newest last. */
  notices: Logged<LiveNotice>[];
  chat: Logged<LiveChatLine>[];
  /** `null` while the stream is up. */
  error: string | null;
  /** The game cannot be watched, and is not being asked for again. */
  isOver: boolean;
};

const EmptyGame: LiveGame = {
  isWatching: false,
  room: {
    phase: 'waiting',
    rule: null,
    map: null,
    rotationIndex: 0,
    rotationLength: 0,
    maximumPlayers: 0,
    roundSeconds: null,
    roundCount: null,
    tickets: [null, null],
    roundsWon: [0, 0],
    captureClocks: [null, null],
    dogTags: null,
    destabilizers: null,
  },
  clock: null,
  players: [],
  actors: [],
  objectives: [],
  items: [],
  dogTags: [],
};

const EmptyState: LiveGameState = { game: EmptyGame, feed: [], notices: [], chat: [], error: null, isOver: false };

/** Follows a game as it is played, joining it again whenever the stream is lost. */
export function useLiveGame(identifier: string): LiveGameState {
  const [state, setState] = useState(EmptyState);

  useEffect(() => {
    const controller = new AbortController();
    let retry: number | undefined;
    let nextId = 1;

    function take(data: string) {
      const message = JSON.parse(data) as LiveMessage;
      const lines = message.events.map((event) => ({ ...event, id: nextId++, age: message.now - event.at }));

      const kills = lines.filter((line) => line.type === 'kill').filter(({ age }) => age < FeedMilliseconds);
      const notices = lines.filter((line) => line.type === 'notice').filter(({ age }) => age < NoticeMilliseconds);

      setState((current) => ({
        ...current,
        error: null,
        game: { ...current.game, ...message.sections },
        chat: [...current.chat, ...lines.filter((line) => line.type === 'chat')].slice(-ChatLines),
        feed: [...current.feed, ...kills].slice(-FeedLines),
        notices: [...current.notices, ...notices].slice(-NoticeLines),
      }));

      for (const { id, age } of kills) {
        window.setTimeout(
          () => setState((current) => ({ ...current, feed: current.feed.filter((line) => line.id !== id) })),
          FeedMilliseconds - age,
        );
      }

      for (const { id, age } of notices) {
        window.setTimeout(
          () => setState((current) => ({ ...current, notices: current.notices.filter((line) => line.id !== id) })),
          NoticeMilliseconds - age,
        );
      }
    }

    async function follow() {
      try {
        // The backend sends a new viewer its recent chat again, so what was here goes.
        setState((current) => ({ ...current, feed: [], notices: [], chat: [] }));
        const path = `/api/games/${encodeURIComponent(identifier)}/live`;
        const { ticket } = await apiRequest<{ ticket: string }>(`${path}/ticket`, { method: 'POST' });
        await apiStream(path, {
          ticket,
          signal: controller.signal,
          onMessage: take,
        });
        leave('The connection to the game server was lost. Trying again…', false);
      } catch (error) {
        const isOver = error instanceof ApiError && FinalStatuses.has(error.status);
        leave(error instanceof ApiError ? describeError(error) : 'The live view was interrupted.', isOver);
      }
    }

    function leave(error: string, isOver: boolean) {
      if (controller.signal.aborted) {
        return;
      }

      setState((current) => ({ ...current, error, isOver, game: { ...current.game, isWatching: false } }));

      if (!isOver) {
        retry = window.setTimeout(() => void follow(), RetryMilliseconds);
      }
    }

    void follow();

    return () => {
      controller.abort();
      window.clearTimeout(retry);
    };
  }, [identifier]);

  return state;
}
