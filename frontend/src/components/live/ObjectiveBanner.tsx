import type { LiveGame, LiveNotice } from '../../lib/live/liveGameTypes';
import type { Logged } from '../../lib/live/useLiveGame';
import { LivePersonName } from './LivePersonName';

/** What was just done with the objective, on the band the game runs across the screen. */
export function ObjectiveBanner({ notices, game }: { notices: Logged<LiveNotice>[]; game: LiveGame }) {
  return (
    <div aria-live="polite">
      {notices.length === 0 ? null : (
        <div className="bg-black/75 px-4 py-2 text-center text-lg font-semibold leading-snug text-white sm:text-2xl">
          {notices.map((notice) => (
            <p key={notice.id} className="break-words">
              <LivePersonName person={notice.person} game={game} /> {notice.text}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
