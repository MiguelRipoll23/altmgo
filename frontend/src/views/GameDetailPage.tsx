'use client';

import { LockKeyhole } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { ApiError, apiRequest, describeError } from '../api';
import { LoadingBlock, formatNumber } from '../components/DataDisplay';
import { EditSettingsLink } from '../components/EditSettingsLink';
import { MapPlate } from '../components/MapPlate';
import { PageTabs } from '../components/PageTabs';
import { PingIndicator } from '../components/PingIndicator';
import { StatusMessage } from '../components/StatusMessage';
import type { Game } from '../components/GameCard';
import { TeamRoster, type RosterBot, type RosterPlayer } from '../components/game/TeamRoster';
import { characterLevel } from '../lib/game';
import { gameSection } from '../lib/gameEvents';
import { ruleName } from '../lib/gameModes';
import { mapName } from '../lib/maps';
import { cn } from '../lib/utils';

type GameRound = { rule: number; map: number; flag: number };

/** Which of a game's three views is being read. */
export type GameArea = 'teams' | 'playlist' | 'settings';

/** What each view is called, as the tab names it. */
const AreaLabels: Record<GameArea, string> = {
  teams: 'Teams',
  playlist: 'Map & rules',
  settings: 'Settings',
};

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
 * The figures band is the game's own Join Game footer: MAP, RULE, DEDICATED,
 * PASSWORD, PLAYER, AVG. LEVEL, PING and HOST, stencilled in teal over each
 * value.
 *
 * Teams, Map & rules and Settings are three addresses rather than three panels
 * under one: each is a view of the same record, and a reader who reloads or
 * shares the page should come back to the view they were reading. The first is
 * the bare game path, so the address the games list has always linked to still
 * opens the room it names.
 */
export function GameDetailView({
  identifier,
  area = 'teams',
  game: initialGame,
  error: initialError,
}: {
  identifier: string;
  area?: GameArea;
  game?: GameDetails | null;
  error?: string | null;
}) {
  const [game, setGame] = useState<GameDetails | null>(initialGame ?? null);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [loaded, setLoaded] = useState(initialGame !== undefined);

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
        );

        if (!cancelled) {
          setGame(payload.game);
          setError(null);
        }
      } catch (caught: unknown) {
        if (cancelled) {
          return;
        }

        if (caught instanceof ApiError && caught.status === 401) {
          window.location.assign('/signout');
          return;
        }

        if (caught instanceof ApiError && caught.status === 404) {
          setGame(null);
          setError(null);
          return;
        }

        setError(describeError(caught));
      } finally {
        if (!cancelled) {
          setLoaded(true);
        }
      }
    }

    void read();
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

  if (!loaded && error === null) {
    return <LoadingBlock centered />;
  }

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
  const gamePath = `/dashboard/games/${encodeURIComponent(identifier)}`;

  return (
    <div className="space-y-6">
      {error === null ? null : <StatusMessage kind="error">{error}</StatusMessage>}

      <div>
        <p className="mgo-label text-sm">{gameSection(game)} · {game.lobbyName ?? 'Lobby'}</p>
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
        <dl className="grid grid-cols-2 gap-px bg-border/60 sm:grid-cols-4">
          <Figure label="Map">{mapName(map)}</Figure>
          <Figure label="Rule">{ruleName(rule)}</Figure>
          <Figure label="Dedicated">{game.dedicated ? 'Yes' : 'No'}</Figure>
          <Figure label="Password">{game.hasPassword ? 'Yes' : 'No'}</Figure>
          <Figure label="Player">
            {formatNumber(game.players)}/{formatNumber(game.maximumPlayers)}
          </Figure>
          <Figure label="Avg. level">{averageLevel(game.roster)}</Figure>
          <Figure label="Ping">
            <PingIndicator ping={game.ping} />
          </Figure>
          <Figure label="Host">{game.hostName ?? '—'}</Figure>
        </dl>

        {game.comment.trim() === '' ? null : (
          <div className="border-t border-border/70 px-5 py-3">
            <p className="mgo-label text-sm">Comment</p>
            <p className="mt-0.5 whitespace-pre-wrap text-lg text-white">{game.comment}</p>
          </div>
        )}
      </section>

      <PageTabs
        label="Sections of this game"
        tabs={[
          { to: gamePath, label: AreaLabels.teams },
          { to: `${gamePath}/playlist`, label: AreaLabels.playlist },
          { to: `${gamePath}/host-settings`, label: AreaLabels.settings },
        ]}
      />

      {area === 'teams' ? (
        <TeamRoster
          rule={rule}
          hostIdentifier={game.hostIdentifier}
          players={game.roster}
          bots={bots}
          maximumPlayers={game.maximumPlayers}
        />
      ) : null}

      {area === 'playlist' ? <Playlist rotation={game.rotation} current={game.currentGame} /> : null}

      {area === 'settings' ? <HostSettings game={game} /> : null}
    </div>
  );
}

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="bg-[#111819] px-5 py-3">
      <dt className="mgo-label text-sm">{label}</dt>
      <dd className="mt-0.5 font-display text-xl font-bold leading-tight text-white sm:text-2xl">{children}</dd>
    </div>
  );
}

/** The mean level of the room's players, as the games list reports it. */
function averageLevel(players: RosterPlayer[]): string {
  if (players.length === 0) {
    return '—';
  }

  const total = players.reduce((sum, player) => sum + characterLevel(player.experience), 0);

  return formatNumber(Math.round(total / players.length));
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
    ['Lock On (auto aim)', settingState(settings?.autoAim)],
    ['Enemy nametag display', settingState(settings?.enemyNametags)],
    ['Silent mode', settingState(settings?.silentMode)],
    ['Auto-assign teams', settingState(settings?.autoAssign)],
    ['Swap sides between rounds', settingState(settings?.teamsSwitch)],
    ['Ghost pranks', settingState(settings?.ghosts)],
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
