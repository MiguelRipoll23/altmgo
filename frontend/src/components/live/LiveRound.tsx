import { useState } from 'react';
import type { LiveGame } from '../../lib/live/liveGameTypes';
import type { LiveGameState } from '../../lib/live/useLiveGame';
import { cn } from '../../lib/utils';
import { KillFeed } from './KillFeed';
import { LiveMap } from './LiveMap';
import { LivePlayerList } from './LivePlayerList';
import { LiveScore } from './LiveScore';
import { LiveScoreboard } from './LiveScoreboard';
import { ObjectiveBanner } from './ObjectiveBanner';

/** The round being played: the overhead map, and the game's own screen laid over it. */
export function LiveRound({
  game,
  feed,
  notices,
  showsScores,
  showsPlayers,
}: {
  game: LiveGame;
  feed: LiveGameState['feed'];
  notices: LiveGameState['notices'];
  showsScores: boolean;
  showsPlayers: boolean;
}) {
  const [followed, setFollowed] = useState<number | null>(null);
  const followedNow = game.actors.some(({ slot }) => slot === followed) ? followed : null;

  return (
    <div className="mgo-map-cells relative h-[78vh] min-h-96 w-full overflow-hidden border border-border">
      <LiveMap game={game} followed={followedNow} onFollow={setFollowed} />

      {showsScores ? (
        <LiveScoreboard game={game} />
      ) : (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-2">
            <LiveScore game={game} />
          </div>
          <div
            className={cn(
              'pointer-events-none absolute left-3 top-16 max-w-[calc(100%-1.5rem)] lg:top-3 lg:max-w-[38%]',
              showsPlayers && 'max-lg:hidden',
            )}
          >
            <KillFeed lines={feed} game={game} />
          </div>
          <div className="pointer-events-none absolute inset-x-0 top-20">
            <ObjectiveBanner notices={notices} game={game} />
          </div>

          {showsPlayers ? (
            <div className="absolute right-3 top-16 max-h-[calc(100%-8rem)] w-52 overflow-y-auto lg:top-3 lg:max-h-[calc(100%-5rem)]">
              <LivePlayerList game={game} followed={followedNow} onFollow={setFollowed} />
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
