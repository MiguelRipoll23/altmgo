'use client';

import { ChevronLeft, ListOrdered, MessageSquare, Users } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { LiveBriefing } from '../components/live/LiveBriefing';
import { LiveChat } from '../components/live/LiveChat';
import { LiveRound } from '../components/live/LiveRound';
import { LiveToolbar, type LiveTool } from '../components/live/LiveToolbar';
import { StatusMessage } from '../components/StatusMessage';
import { PhaseLabels, liveRuleName } from '../lib/live/liveFormat';
import type { LiveRoom } from '../lib/live/liveGameTypes';
import { useChatPanel } from '../lib/live/useChatPanel';
import { useLiveGame, type LiveGameState } from '../lib/live/useLiveGame';
import { mapName } from '../lib/maps';

/**
 * A dedicated game as it is being played: the overhead map under the game's own score,
 * kill feed and objective messages. Between rounds it is the briefing instead. The scores,
 * the players and the chat are opened over either when they are wanted.
 */
export function LiveGamePage({ identifier }: { identifier: string }) {
  const live = useLiveGame(identifier);
  const { game, error, isOver } = live;
  const { room } = game;
  const hasRoom = room.phase !== 'waiting' && game.players.length > 0;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Link
          href={`/dashboard/games/${encodeURIComponent(identifier)}`}
          aria-label="Back to the game"
          title="Back to the game"
          className="flex size-9 items-center justify-center border border-border text-muted-foreground hover:border-mgo-orange hover:text-white"
        >
          <ChevronLeft className="size-5" aria-hidden="true" />
        </Link>
        <h1 className="mgo-title text-2xl sm:text-3xl">Live view</h1>
        {hasRoom ? <p className="mgo-label ml-auto text-sm">{describeRoom(room)}</p> : null}
      </div>

      {error === null ? null : <StatusMessage kind={isOver ? 'error' : 'progress'}>{error}</StatusMessage>}

      {error === null && !game.isWatching ? (
        <StatusMessage kind="progress">Connecting to the game server…</StatusMessage>
      ) : null}

      {game.isWatching && !hasRoom ? (
        <p className="mgo-panel px-5 py-8 text-center text-lg text-muted-foreground">
          Nobody is playing on this server right now. The game appears here when a player joins.
        </p>
      ) : null}

      {hasRoom ? <LiveScreen live={live} /> : null}
    </div>
  );
}

function LiveScreen({ live: { game, feed, notices, chat } }: { live: LiveGameState }) {
  const [showsScores, setShowsScores] = useState(false);
  const [showsPlayers, setShowsPlayers] = useState(false);
  const chatPanel = useChatPanel(chat);
  const isBriefing = game.room.phase === 'briefing';
  const roundTools: LiveTool[] = [
    { label: 'Scoreboard', icon: ListOrdered, isOn: showsScores, onToggle: () => setShowsScores(!showsScores) },
    { label: 'Players', icon: Users, isOn: showsPlayers, onToggle: () => setShowsPlayers(!showsPlayers) },
  ];

  return (
    <div className="relative">
      {isBriefing ? (
        <LiveBriefing game={game} />
      ) : (
        <LiveRound game={game} feed={feed} notices={notices} showsScores={showsScores} showsPlayers={showsPlayers} />
      )}

      <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex flex-col items-start gap-2 *:pointer-events-auto">
        {chatPanel.isOpen ? (
          <div className="w-full">
            <LiveChat lines={chat} game={game} />
          </div>
        ) : null}
        <LiveToolbar
          tools={[
            ...(isBriefing ? [] : roundTools),
            { label: 'Chat', icon: MessageSquare, isOn: chatPanel.isOpen, onToggle: chatPanel.toggle },
          ]}
        />
      </div>
    </div>
  );
}

/** What is being played and where, with what the room is doing while that is not playing. */
function describeRoom({ rule, map, phase }: LiveRoom): string {
  return [
    rule === null ? null : liveRuleName(rule),
    map === null ? null : mapName(map),
    phase === 'round' || phase === 'briefing' ? null : PhaseLabels[phase],
  ]
    .filter((part) => part !== null)
    .join(' · ');
}
