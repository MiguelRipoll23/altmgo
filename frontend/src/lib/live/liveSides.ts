import { isTeamRule } from '../teams';
import type { LivePlayer } from './liveGameTypes';

/** Blue first, then red and Sneaking's third side, as the game lists them. */
const SideOrder = [0, 1, 2];

/**
 * The room in the order the game lists it: one run of rows without headings, whose names
 * tell the sides apart by their colour. Anybody on no side comes after, and spectators last.
 */
export function inSideOrder(players: LivePlayer[], rule: number | null): LivePlayer[] {
  const isTeams = rule === null || isTeamRule(rule);
  const placeOf = ({ isSpectator, team }: LivePlayer) => {
    if (isSpectator) {
      return SideOrder.length + 1;
    }

    const place = team === null || !isTeams ? -1 : SideOrder.indexOf(team);

    return place < 0 ? SideOrder.length : place;
  };

  return [...players].sort((left, right) => placeOf(left) - placeOf(right));
}
