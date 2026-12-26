/**
 * The sides of a match as the game server's roster rows code them: 0 is the blue
 * team, 1 the red team and 2 the orange one, which only some rules field.
 */
export type TeamSide = 'red' | 'blue' | 'orange' | 'none';

export const BlueSide = 0;
export const RedSide = 1;
export const OrangeSide = 2;

/** Deathmatch and Stealth Deathmatch are every player for themselves, so their rosters have no sides. */
const FreeForAllRules = new Set([0, 12]);

export function isTeamRule(rule: number): boolean {
  return !FreeForAllRules.has(rule);
}

export function teamSide(team: number | null): TeamSide {
  return team === RedSide ? 'red' : team === BlueSide ? 'blue' : team === OrangeSide ? 'orange' : 'none';
}

export const TeamLabels: Record<TeamSide, string> = {
  red: 'Red Team',
  blue: 'Blue Team',
  orange: 'Orange Team',
  none: 'Not on a side',
};

/** The order the teams are drawn in: red, then blue, then any third side. */
export const TeamOrder: TeamSide[] = ['red', 'blue', 'orange', 'none'];
