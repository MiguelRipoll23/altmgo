'use client';

import { NewsPanel, NewsReadMore, type NewsItem } from '../components/NewsPanel';
import { ServerFigures } from '../components/ServerFigures';
import { useEffect } from 'react';
import { LoadingBlock, SectionHeading, formatNumber } from '../components/DataDisplay';
import { GameCard, type Game } from '../components/GameCard';
import { StatusMessage } from '../components/StatusMessage';
import { useApiResource } from '../components/useApiResource';

/** The one request this page makes, and everything it draws. */
type Overview = {
  news: NewsItem[];
  games: Game[];
  /** Characters connected to the server right now. */
  connectedPlayers: number;
  /** Games being hosted right now, the rooms still beating. */
  totalGames: number;
  /** Every character created on the server; absent from an older backend. */
  totalCharacters?: number;
  /** Every clan that exists; absent from an older backend. */
  totalClans?: number;
  /** The address the account's most recently active character publishes. */
};

/** The word a game with no lobby named is filed under. */
const UnnamedLobby = 'Unknown lobby';

/**
 * The page the dashboard opens with: the latest thing the server has said, and
 * what it is running right now.
 *
 * It is one request. The page was reading the news, the games and the figures
 * separately, which meant three round trips before anything could be drawn and
 * three ways for the page to fail.
 * It is the page a reader lands on first, so it is the one where the wait is most
 * visible and the one where a half-drawn page is most confusing. One route now
 * answers all of it. The account's external address is not shown here; it is set
 * per character on the characters page.
 *
 * The page is also called "games" rather than "rooms" everywhere it names what it
 * lists. A room is the word the game server's tables use, and it leaked into the
 * page through the query rather than because the reader had ever heard it; the
 * player-facing word for the thing is a game, and the sidebar already calls the
 * page that shows them "Games".
 *
 * The figures sit in one line under the title rather than on tiles. How many
 * players are on the server, how many games are up and what address the reader
 * publishes are the size of the thing and the reader's own place in it — context
 * to be read or skipped in one glance, not the weight a row of bordered cards
 * under a heading gives to what a reader looks at first. The two counts are
 * coloured text rather than badges, because they are numbers to read rather than
 * labels on a thing, and the games count is read over the same window as the list
 * below it: a room whose host stopped answering is gone from the list and gone
 * from the count, so the number above the cards is the number of cards. Neither
 * says "hosted", because a game is a game while it is up and the page is about
 * what is up. The second is always plural, because a count that changes its noun
 * as it crosses one is arithmetic the reader can do and a flicker they should not
 * watch. `total players` did not come back at all: it is the one figure that only
 * ever goes up and says nothing about whether the server is being used.
 *
 * The page says it is reading once, in one place. It was saying it three times —
 * where the figures are, for the news, and for the games — which is a page that
 * reads as though it were doing three things, and it is one request, so there is
 * one moment of not knowing anything. Every other page says this once, in the
 * place its content will be.
 *
 * The cards are not inside a panel, and they are not under a heading of their
 * own. They are the page's content, set in a grid under the lobby each belongs
 * to: a card inside a bordered box inside a bordered box is two frames around one
 * thing, and a heading whose only content was that the things below it were the
 * things below them is a third frame drawn in words. The lobby name is the
 * heading, and it carries the count beside it.
 *
 * The lobby table this page used to carry went with that: it listed every lobby
 * the server runs including the empty ones, so a reader asking where the players
 * were had to count them out of a table. The games already group by the lobby
 * they are in, and a lobby with nothing in it is now simply not on the page.
 *
 * The four restriction flags each lobby carries went with the table, and nothing
 * on the dashboard draws them now: whether a lobby is beginners-only or needs the
 * expansion is a property of the lobby rather than of any game in it, so a lobby
 * with no games in it has nowhere to put the answer. That question needs a lobby
 * page, which this dashboard does not have.
 */
export function OverviewPage() {
  const { data, error } = useApiResource<Overview>('/api/overview');

  // Arriving here is the end of signing in, and the sign-in page is taller than a
  // phone's window, so the reader can be scrolled down it when the form is
  // submitted. A single-page navigation keeps the window where it was, so without
  // this the overview opens at the foot of the page before it rather than at its
  // own top. It scrolls itself on arrival rather than every route doing so, because
  // it is the one page the browser lands on after signing in.
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0 });
  }, []);

  const latest = data?.news[0] ?? null;
  const games = data?.games ?? [];

  // Only lobbies with a game in them are drawn. The map is keyed by name because
  // the name is what a reader recognises and the id is a row number from another
  // table; a game whose lobby the server did not report is filed under a word
  // rather than dropped, since it is still a game somebody can join and "we could
  // not read its lobby" is a different fact from "we are hiding it".
  const groups = new Map<string, Game[]>();

  for (const game of games) {
    const key = game.lobbyName ?? UnnamedLobby;
    const group = groups.get(key);

    if (group === undefined) {
      groups.set(key, [game]);
    } else {
      group.push(game);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeading title="Overview" className="mb-2" />

      {error !== null ? (
        <StatusMessage kind="error">{error}</StatusMessage>
      ) : data === null ? (
        // One reading for the whole page, because there is one request and so one
        // moment of not knowing anything, and because every other page in the
        // dashboard says this once in the place its content will be.
        <LoadingBlock centered />
      ) : (
        <>
          <ServerFigures
            online={data.connectedPlayers}
            gamesHosted={data.totalGames}
            games={data.games}
            characters={data.totalCharacters}
            clans={data.totalClans}
          />

          {latest === null ? (
            <p className="text-base text-muted-foreground">
              The server has not published any news.
            </p>
          ) : (
            <NewsPanel
              item={latest}
              position={1}
              total={data.news.length}
              href={`/dashboard/news/${latest.id}`}
              clamp
              footer={<NewsReadMore />}
            />
          )}

          {/* The games are the page, so there is no heading above them. "Games being
              hosted" sat over a set of cards that each already name their map and
              their mode, under headings that name the lobby they are in — a
              heading whose only content was that the things below it were the
              things below them. The lobby name is the heading now, and it is set at
              the size a heading is set at rather than at the size a heading inside
              a heading is set at, because there is no longer one above it.

              The link to the games page went with it. The sidebar is a click away
              and offers the same list with the filters on it, so a link here was a
              second way to the same games for no gain, and it sat where the
              reader's eye lands first. */}
          {games.length === 0 ? (
            <p className="text-base text-muted-foreground">
              No game is being hosted right now.
            </p>
          ) : (
            <div className="space-y-8">
              {[...groups.entries()].map(([lobby, lobbyGames]) => (
                <section key={lobby} className="space-y-3">
                  <div className="flex items-baseline gap-2">
                    <h2 className="text-lg font-extrabold tracking-tight text-foreground">
                      {lobby}
                    </h2>
                    <p className="text-base text-muted-foreground tabular-nums">
                      {formatNumber(lobbyGames.length)}{' '}
                      {lobbyGames.length === 1 ? 'game' : 'games'}
                    </p>
                  </div>

                  <ul className="flex flex-col gap-3">
                    {lobbyGames.map((game) => (
                      <li key={game.id} className="min-w-0">
                        <GameCard game={game} />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}