import type { GameplayEndpoint } from './spectatorConnectionService.js';
import { LiveGameService, type LiveViewer } from './liveGameService.js';

/** Keeps one connection per game being watched, opened by its first viewer and closed by its last. */
export class LiveGameHubService {
  private readonly games = new Map<string, LiveGameService>();

  /** Seats a viewer at a game, and answers what takes it away again. */
  join(endpoint: GameplayEndpoint, serviceKey: string, viewer: LiveViewer): () => void {
    const key = `${endpoint.host}:${endpoint.port}`;
    let game = this.games.get(key);

    if (game === undefined) {
      game = new LiveGameService(endpoint, serviceKey, () => this.games.delete(key));
      this.games.set(key, game);
    }

    return game.join(viewer);
  }
}
