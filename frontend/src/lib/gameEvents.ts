import type { Game } from '../components/GameCard';

/** An event whose games are read on its own page rather than in the games list. */
export type GameEvent = 'survival' | 'tournament';

/** Lobby subtypes of the events, as the game server's `LobbySubtypeConstants` numbers them. */
const EventSubtypes: Record<number, GameEvent> = { 3: 'tournament', 4: 'survival' };

/** What each event is called, and where its games are read. */
export const GameEvents: Record<GameEvent, { label: string; gamesPath: string }> = {
  survival: { label: 'Survival', gamesPath: '/dashboard/survival/games' },
  tournament: { label: 'Tournament', gamesPath: '/dashboard/tournament/games' },
};

/** The event a game belongs to, or null for a game anybody can join. */
export function gameEvent(game: Pick<Game, 'lobbySubtype'>): GameEvent | null {
  return game.lobbySubtype === undefined ? null : (EventSubtypes[game.lobbySubtype] ?? null);
}

/** The name of the section a game is read under. */
export function gameSection(game: Pick<Game, 'lobbySubtype'>): string {
  const event = gameEvent(game);

  return event === null ? 'Games' : `${GameEvents[event].label} games`;
}
