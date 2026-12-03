import { Gamepad2, LockKeyhole, Map as MapIcon, Settings2, Users } from 'lucide-react';
import { formatNumber } from '../components/DataDisplay';
import { StatusMessage } from '../components/StatusMessage';
import type { Game } from '../components/GameCard';
import { TeamRoster, type RosterBot, type RosterPlayer } from '../components/game/TeamRoster';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { ruleName } from '../lib/gameModes';
import { mapImage, mapName } from '../lib/maps';
import { cn } from '../lib/utils';

type GameRound = { rule: number; map: number; flag: number };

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
 * A live game, rendered on the server: the map it is on, both teams with every
 * member — bots included — the playlist, and the host's settings.
 *
 * The figures band under the map is the game's own Join Game footer: MAP, RULE,
 * PLAYER and HOST, stencilled in teal over each value.
 */
export function GameDetailView({ game, error }: { game: GameDetails | null; error: string | null }) {
  if (game === null) {
    return (
      <div className="space-y-4">
        <h1 className="mgo-title text-3xl">Join Game</h1>
        {error === null ? null : <StatusMessage kind="error">{error}</StatusMessage>}
        <p className="text-lg text-muted-foreground">This game is no longer being hosted.</p>
      </div>
    );
  }

  const currentRound = game.rotation[game.currentGame];
  const rule = currentRound?.rule ?? game.rule;
  const map = currentRound?.map ?? game.map;
  const image = mapImage(map);
  const bots = game.bots ?? [];

  return (
    <div className="space-y-6">
      <div>
        <p className="mgo-label text-sm">Join Game · {game.lobbyName ?? 'Lobby'}</p>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="mgo-title min-w-0 truncate text-3xl sm:text-4xl">{game.name}</h1>
          {game.hasPassword ? (
            <LockKeyhole className="size-5 text-mgo-orange" aria-label="Password protected" role="img" />
          ) : null}
        </div>
      </div>

      <section className="mgo-panel overflow-hidden">
        <div className="relative aspect-[16/6] min-h-48 bg-black/40">
          {image === null ? (
            <div className="flex size-full items-center justify-center">
              <MapIcon className="size-12 text-muted-foreground/50" aria-hidden="true" />
            </div>
          ) : (
            <img src={image} alt={mapName(map)} className="absolute inset-0 size-full object-cover" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
          <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(0,0,0,0.18)_0_1px,transparent_1px_3px)]" />
        </div>

        <dl className="grid grid-cols-2 gap-px bg-border/60 sm:grid-cols-4">
          <Figure label="Map" value={mapName(map)} />
          <Figure label="Rule" value={ruleName(rule)} />
          <Figure
            label="Player"
            value={`${formatNumber(game.players)}/${formatNumber(game.maximumPlayers)}`}
          />
          <Figure label="Host" value={game.dedicated ? 'Gameplay server' : game.hostName ?? '—'} />
        </dl>

        {game.comment.trim() === '' ? null : (
          <p className="whitespace-pre-wrap border-t border-border/70 px-5 py-4 text-lg text-mgo-teal">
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
      <dd className="mt-0.5 text-xl font-semibold leading-tight text-white sm:text-2xl">{value}</dd>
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
        const image = mapImage(round.map);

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
              {image === null ? null : (
                <img src={image} alt="" loading="lazy" className="size-full object-cover" />
              )}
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
