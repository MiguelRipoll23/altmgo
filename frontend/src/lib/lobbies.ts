import type { Game } from '../components/GameCard';

/** A lobby and the games currently hosted in it. */
export type LobbyGroup = {
  name: string;
  games: Game[];
};

/** How many people are playing across a lobby's games. */
function playersIn(group: LobbyGroup): number {
  return group.games.reduce((total, game) => total + game.players, 0);
}

/**
 * When a lobby's most recent game was written, as milliseconds since the epoch.
 *
 * The server lists games newest first, but a group is keyed by lobby, so the
 * lobby's own recency is the newest of the rooms in it. A room with no timestamp
 * (an older backend) contributes nothing rather than making the whole group look
 * stale, so a tie falls to the other rooms and then to the name.
 */
function lastUpdate(group: LobbyGroup): number {
  let newest = 0;

  for (const game of group.games) {
    const wrote = game.updatedAt === undefined ? 0 : Date.parse(game.updatedAt);

    if (Number.isFinite(wrote) && wrote > newest) {
      newest = wrote;
    }
  }

  return newest;
}

/**
 * Orders lobbies by how busy they are and how recently they were written.
 *
 * The first key is the total number of players across the lobby's games, not the
 * number of games: a lobby with one full room is busier than a lobby with three
 * empty ones, and the point of the ordering is to put a place somebody can join
 * and play right now at the top. Recency breaks a tie, so between two equally
 * busy lobbies the one whose host has written most recently is shown first, and a
 * name last keeps the order total rather than letting equal groups swap places on
 * each refresh.
 */
export function compareLobbies(left: LobbyGroup, right: LobbyGroup): number {
  return (
    playersIn(right) - playersIn(left) ||
    lastUpdate(right) - lastUpdate(left) ||
    left.name.localeCompare(right.name)
  );
}

/** The groups in the order the pages draw them. */
export function sortLobbies(groups: LobbyGroup[]): LobbyGroup[] {
  return [...groups].sort(compareLobbies);
}
