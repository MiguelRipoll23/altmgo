'use client';

import { Gamepad2, LockKeyhole, Settings2, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ApiError, apiRequest, describeError } from '../api';
import { formatNumber } from '../components/DataDisplay';
import { EditSettingsLink } from '../components/EditSettingsLink';
import { MapPlate } from '../components/MapPlate';
import { StatusMessage } from '../components/StatusMessage';
import type { Game } from '../components/GameCard';
import { TeamRoster, type RosterBot, type RosterPlayer } from '../components/game/TeamRoster';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { ruleName } from '../lib/gameModes';
import { mapName } from '../lib/maps';
import { cn } from '../lib/utils';
import { readSessionToken } from '../session';

type GameRound = { rule: number; map: number; flag: number };

/**
 * How often the page reads the game again while it is open.
 *
 * The same minute the games list refreshes at, because it is the same fact
 * going stale: a game is rewritten by its host on a heartbeat, and its roster,
 * round and player count all move while it is being played. The list without
 * this page would show that a game is up and then hand the reader a roster from
 * whenever they opened it.
 */
const RefreshSeconds = 60;

/** One live room in full, as `/api/games/:id` answers it. */
export type GameDetails = Game & {
  hostIdentifier: number;
  currentGame: number;
  rotation: GameRound[];
  roster: RosterPlayer[];
  bots?: RosterBot[];
  hostSettings: {
    nonStat: boolean;
    friendlyFire: boolean;
    autoAim: boolean;
    uniquesEnabled: boolean;
    enemyNametags: boolean;
    silentMode: boolean;
    autoAssign: boolean;
    teamsSwitch: boolean;
    ghosts: boolean;
    voiceChat: boolean;
    levelLimitEnabled: boolean;
    levelLimitBase: number;
    levelLimitTolerance: number;
  } | null;
};

function settingState(value: boolean | undefined): string {
  return value === undefined ? 'Unavailable' : value ? 'Yes' : 'No';
}

/**
 * A live game: the map it is on, both teams with every member — bots included —
 * the playlist, and the host's settings.
 *
 * The first paint comes from the server, which read the game with the reader's
 * session; from then on the page reads itself again once a minute, so a roster
 * that fills up or a game that ends is reflected without a reload.
 *
 * The figures band under the map is the game's own Join Game footer: MAP, RULE,
 * PLAYER and HOST, stencilled in teal over each value.
 */
export function GameDetailView({
  identifier,
  game: initialGame,
  error: initialError,
}: {
  identifier: string;
  game: GameDetails | null;
  error: string | null;
}) {
  const [game, setGame] = useState(initialGame);
  const [error, setError] = useState(initialError);

  // The page reads itself again while it is open, at the pace the games list
  // does. A game that has ended answers 404, and the page stops drawing it
  // rather than leaving the last roster on screen for a game nobody can join;
  // any other failed read keeps the last known state up beside the error,
  // because a game that is still being hosted is better shown a minute old than
  // withdrawn for one bad request.
  //
  // A hidden tab is not refreshed, as on the games list: a browser throttles a
  // timer in one anyway, and the first tick after the tab comes back is a fresh
  // read. The interval is armed once, since `identifier` is the only thing it
  // depends on.
  useEffect(() => {
    let cancelled = false;

    async function read() {
      try {
        const payload = await apiRequest<{ game: GameDetails }>(
          `/api/games/${encodeURIComponent(identifier)}`,
          { token: readSessionToken() },
        );

        if (!cancelled) {
          setGame(payload.game);
          setError(null);
        }
      } catch (caught: unknown) {
        // A 401 is the session ending rather than this page failing, so it is
        // left to the same sign-out the pages read through `useApiResource` get.
        if (cancelled || (caught instanceof ApiError && caught.status === 401)) {
          return;
        }

        if (caught instanceof ApiError && caught.status === 404) {
          setGame(null);
          setError(null);
          return;
        }

        setError(describeError(caught));
      }
    }

    const timer = window.setInterval(() => {
      if (!document.hidden) {
        void read();
      }
    }, RefreshSeconds * 1000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [identifier]);

  if (game === null) {
    return (
      <div className="space-y-4">
        <h1 className="mgo-title text-3xl">Games</h1>
        {error === null ? null : <StatusMessage kind="error">{error}</StatusMessage>}
        <p className="text-lg text-muted-foreground">This game is no longer being hosted.</p>
      </div>
    );
  }

  const currentRound = game.rotation[game.currentGame];
  const rule = currentRound?.rule ?? game.rule;
  const map = currentRound?.map ?? game.map;
  const bots = game.bots ?? [];

  return (
    <div className="space-y-6">
      {error === null ? null : <StatusMessage kind="error">{error}</StatusMessage>}

      <div>
        <p className="mgo-label text-sm">Games · {game.lobbyName ?? 'Lobby'}</p>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="mgo-title min-w-0 truncate text-3xl sm:text-4xl">{game.name}</h1>
          {game.hasPassword ? (
            <LockKeyhole className="size-5 text-mgo-orange" aria-label="Password protected" role="img" />
          ) : null}
          {game.dedicated ? (
            <div className="ml-auto">
              <EditSettingsLink gameIdentifier={game.id} hostName={game.hostName} />
            </div>
          ) : null}
        </div>
      </div>

      <section className="mgo-panel overflow-hidden">
        <div className="relative h-24 bg-black/40 sm:h-28">
          <MapPlate map={map} className="absolute inset-0" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          <p className="absolute bottom-2 left-5 mgo-title text-xl sm:text-2xl">{mapName(map)}</p>
        </div>

        <dl className="grid grid-cols-2 gap-px bg-border/60 sm:grid-cols-4">
          <Figure label="Map" value={mapName(map)} />
          <Figure label="Rule" value={ruleName(rule)} />
          <Figure
            label="Player"
            value={`${formatNumber(game.players)}/${formatNumber(game.maximumPlayers)}`}
          />
          <Figure label="Host" value={game.hostName ?? '—'} />
        </dl>

        {game.comment.trim() === '' ? null : (
          <p className="whitespace-pre-wrap border-t border-border/70 px-5 py-4 text-lg text-white">
            {game.comment}
          </p>
        )}
      </section>

      <Tabs defaultValue="teams">
        <TabsList>
          <TabsTrigger value="teams">
            <Users className="size-4" aria-hidden="true" />
            Teams
          </TabsTrigger>
          <TabsTrigger value="playlist">
            <Gamepad2 className="size-4" aria-hidden="true" />
            Map &amp; rules
          </TabsTrigger>
          <TabsTrigger value="settings">
            <Settings2 className="size-4" aria-hidden="true" />
            Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="teams">
          <TeamRoster
            rule={rule}
            hostIdentifier={game.hostIdentifier}
            players={game.roster}
            bots={bots}
          />
        </TabsContent>

        <TabsContent value="playlist">
          <Playlist rotation={game.rotation} current={game.currentGame} />
        </TabsContent>

        <TabsContent value="settings">
          <HostSettings game={game} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[#111819] px-5 py-3">
      <dt className="mgo-label text-sm">{label}</dt>
      <dd className="mt-0.5 font-display text-xl font-bold leading-tight text-white sm:text-2xl">{value}</dd>
    </div>
  );
}

function Playlist({ rotation, current }: { rotation: GameRound[]; current: number }) {
  if (rotation.length === 0) {
    return <p className="text-lg text-muted-foreground">No playlist information is available.</p>;
  }

  return (
    <ol className="flex flex-col gap-1">
      {rotation.map((round, index) => {
        const active = index === current;

        return (
          <li
            key={`${index}-${round.rule}-${round.map}`}
            className={cn(
              'mgo-menu-item flex items-center gap-4 px-3 py-2',
              active ? 'mgo-selected' : 'mgo-strip',
            )}
            aria-current={active ? 'step' : undefined}
          >
            <span className="w-8 shrink-0 font-label text-lg tabular-nums">
              {String(index + 1).padStart(2, '0')}
            </span>
            <span className="relative h-12 w-20 shrink-0 overflow-hidden bg-black/40">
              <MapPlate map={round.map} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-lg font-semibold">{mapName(round.map)}</span>
              <span className="block truncate text-base opacity-85">{ruleName(round.rule)}</span>
            </span>
            {active ? (
              <span className="font-label text-sm uppercase tracking-[0.14em]">Now playing</span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

function HostSettings({ game }: { game: GameDetails }) {
  const settings = game.hostSettings;
  const levelLimit =
    settings === null
      ? 'Unavailable'
      : !settings.levelLimitEnabled
        ? 'None'
        : `Base ${formatNumber(settings.levelLimitBase)} (±${formatNumber(settings.levelLimitTolerance)})`;

  const rows: [string, string][] = [
    ['Level limit', levelLimit],
    ['Stats recorded', settingState(settings === null ? undefined : !settings.nonStat)],
    ['Dedicated host', settingState(game.dedicated)],
    ['Friendly fire', settingState(settings?.friendlyFire)],
    ['Auto aim', settingState(settings?.autoAim)],
    ['Enemy name tags', settingState(settings?.enemyNametags)],
    ['Silent mode', settingState(settings?.silentMode)],
    ['Auto-assign teams', settingState(settings?.autoAssign)],
    ['Team switching', settingState(settings?.teamsSwitch)],
    ['Ghosts', settingState(settings?.ghosts)],
    ['Voice chat', settingState(settings?.voiceChat)],
    ['Unique characters', settingState(settings?.uniquesEnabled)],
  ];

  return (
    <dl className="grid gap-1 sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label} className="mgo-strip flex items-center justify-between gap-4 px-4 py-2.5">
          <dt className="mgo-label text-sm">{label}</dt>
          <dd className="text-lg font-semibold text-white">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
