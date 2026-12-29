import type { Game } from '../components/GameCard';
import { ruleName } from './gameModes';
import { sortLobbies, type LobbyGroup } from './lobbies';
import { mapName } from './maps';

/** The word a game with no lobby named is filed under. */
export const UnnamedLobby = 'Unknown lobby';

/** The filters a reader picks from a list. An empty value does not narrow. */
export const ChoiceKeys = ['lobby', 'mode', 'map', 'seats', 'access', 'host', 'bots'] as const;

export type ChoiceKey = (typeof ChoiceKeys)[number];

/** Everything that shapes the list: the search, the choices and the order. */
export type GameFilters = Record<ChoiceKey, string> & { search: string; order: string };

export type FilterOption = { value: string; label: string };

/** What each filter is called while nothing is picked in it. */
export const ChoiceLabels: Record<ChoiceKey, string> = {
  lobby: 'Lobby',
  mode: 'Mode',
  map: 'Map',
  seats: 'Seats',
  access: 'Access',
  host: 'Host',
  bots: 'Bots',
};

/** The filters whose values never change; the others list what the server is running. */
const FixedOptions: Partial<Record<ChoiceKey, FilterOption[]>> = {
  seats: [
    { value: 'free', label: 'Free seats' },
    { value: 'empty', label: 'Nobody playing' },
  ],
  access: [
    { value: 'open', label: 'No password' },
    { value: 'locked', label: 'Password protected' },
  ],
  host: [
    { value: 'dedicated', label: 'Dedicated server' },
    { value: 'player', label: 'Hosted by a player' },
  ],
  bots: [
    { value: 'without', label: 'No bots' },
    { value: 'with', label: 'With bots' },
  ],
};

export const OrderOptions: FilterOption[] = [
  { value: 'players', label: 'Most players' },
  { value: 'name', label: 'Game name' },
  { value: 'map', label: 'Map name' },
  { value: 'mode', label: 'Mode name' },
];

const DefaultOrder = 'players';

export const NoFilters: GameFilters = {
  search: '',
  order: DefaultOrder,
  lobby: '',
  mode: '',
  map: '',
  seats: '',
  access: '',
  host: '',
  bots: '',
};

/** Whether a game passes one choice. */
function matchesChoice(game: Game, key: ChoiceKey, value: string): boolean {
  if (value === '') {
    return true;
  }

  switch (key) {
    case 'lobby':
      return (game.lobbyName ?? UnnamedLobby) === value;
    case 'mode':
      return String(game.rule) === value;
    case 'map':
      return String(game.map) === value;
    case 'seats':
      // A room with no stated maximum is not known to be full, so it counts as open.
      return value === 'empty'
        ? game.players === 0
        : game.maximumPlayers <= 0 || game.players < game.maximumPlayers;
    case 'access':
      return game.hasPassword === (value === 'locked');
    case 'host':
      return game.dedicated === (value === 'dedicated');
    case 'bots':
      // An older backend sends no members, so the room cannot be judged and is kept.
      return game.members === undefined || game.members.some((member) => member.bot) === (value === 'with');
  }
}

/** Whether a game passes the search and every choice, leaving one of them out when asked. */
function matches(game: Game, filters: GameFilters, except?: ChoiceKey): boolean {
  const needle = filters.search.trim().toLowerCase();

  return (
    [game.name, game.hostName ?? ''].some((text) => text.toLowerCase().includes(needle)) &&
    ChoiceKeys.every((key) => key === except || matchesChoice(game, key, filters[key]))
  );
}

export function filterGames(games: Game[], filters: GameFilters): Game[] {
  return games.filter((game) => matches(game, filters));
}

/** The values one filter offers: those the server is running, and the one already picked. */
function optionsOf(key: ChoiceKey, games: Game[], lobbies: string[], selected: string): FilterOption[] {
  const fixed = FixedOptions[key];
  if (fixed !== undefined) {
    return fixed;
  }

  if (key === 'lobby') {
    const names = new Set([...lobbies, ...games.map((game) => game.lobbyName ?? UnnamedLobby)]);
    if (selected !== '') {
      names.add(selected);
    }

    return [...names].map((name) => ({ value: name, label: name }));
  }

  const numbers = new Set(games.map((game) => (key === 'mode' ? game.rule : game.map)));
  if (selected !== '') {
    numbers.add(Number(selected));
  }

  return [...numbers]
    .map((number) => ({
      value: String(number),
      label: key === 'mode' ? ruleName(number) : mapName(number),
    }))
    .sort((left, right) => left.label.localeCompare(right.label));
}

/**
 * The values one filter offers, each with the number of games picking it would leave.
 * The count respects every other filter, so a zero says a choice leads nowhere.
 */
export function countedOptions(
  key: ChoiceKey,
  games: Game[],
  lobbies: string[],
  filters: GameFilters,
): (FilterOption & { count: number })[] {
  const candidates = games.filter((game) => matches(game, filters, key));

  return optionsOf(key, games, lobbies, filters[key]).map((option) => ({
    ...option,
    count: candidates.filter((game) => matchesChoice(game, key, option.value)).length,
  }));
}

/** Orders two games by the chosen key; the name and id keep ties from moving on a refresh. */
function compareGames(left: Game, right: Game, order: string): number {
  const byName = left.name.localeCompare(right.name) || left.id - right.id;

  switch (order) {
    case 'name':
      return byName;
    case 'map':
      return mapName(left.map).localeCompare(mapName(right.map)) || byName;
    case 'mode':
      return ruleName(left.rule).localeCompare(ruleName(right.rule)) || byName;
    default:
      return right.players - left.players || byName;
  }
}

/** The games under the lobby each is in, the busiest lobby first. */
export function groupByLobby(games: Game[], order: string = DefaultOrder): LobbyGroup[] {
  const groups = new Map<string, Game[]>();

  for (const game of [...games].sort((left, right) => compareGames(left, right, order))) {
    const name = game.lobbyName ?? UnnamedLobby;
    groups.set(name, [...(groups.get(name) ?? []), game]);
  }

  return sortLobbies([...groups].map(([name, lobbyGames]) => ({ name, games: lobbyGames })));
}

/** Reads the filters out of the page's address, dropping values no filter offers. */
export function readFilters(parameters: URLSearchParams): GameFilters {
  const filters = { ...NoFilters, search: parameters.get('search') ?? '' };

  const order = parameters.get('order');
  if (OrderOptions.some((option) => option.value === order)) {
    filters.order = order ?? DefaultOrder;
  }

  for (const key of ChoiceKeys) {
    const value = parameters.get(key) ?? '';
    const fixed = FixedOptions[key];
    const known =
      fixed !== undefined
        ? fixed.some((option) => option.value === value)
        : key === 'lobby' || /^\d{1,3}$/.test(value);

    if (known) {
      filters[key] = value;
    }
  }

  return filters;
}

/** The address query that holds these filters, empty when nothing is set. */
export function writeFilters(filters: GameFilters): string {
  const parameters = new URLSearchParams();

  for (const key of ['search', ...ChoiceKeys, 'order'] as const) {
    const value = key === 'search' ? filters.search.trim() : filters[key];
    if (value !== NoFilters[key]) {
      parameters.set(key, value);
    }
  }

  return parameters.toString();
}
