import { isTeamRule } from '../teams';
import type { LiveGame, LivePerson, LivePlayer } from './liveGameTypes';

/**
 * The colours the game writes names and draws markers in, read from its own map and
 * name tables: they are not the site's team colours, which are its lobby's.
 */
const TeamColors: Record<number, string> = {
  0: 'rgb(69 104 255)',
  1: 'rgb(249 89 68)',
  2: 'rgb(255 184 96)',
};

/** Somebody on no side: a spectator, or anybody in a free-for-all. */
export const NeutralColor = 'rgb(230 230 230)';
export const SpectatorColor = 'rgb(150 160 165)';

/** What a side's name plate and its half of the score are filled with. */
const PlateColors: Record<number, string> = {
  0: 'rgb(20 24 58 / 0.88)',
  1: 'rgb(84 28 14 / 0.88)',
  2: 'rgb(84 50 14 / 0.88)',
};

export const NeutralPlateColor = 'rgb(48 50 52 / 0.85)';

/** The two bars of a name plate, of which the lower is the dimmer. */
export const HealthColor = 'rgb(255 178 56)';
export const StaminaColor = 'rgb(186 112 34)';

/** Stamina is drawn in this many equal parts. */
export const StaminaParts = 4;

/** The orange the map itself is drawn in. */
export const MapColor = 'rgb(255 154 69)';

export function teamColor(team: number | null): string {
  return (team === null ? undefined : TeamColors[team]) ?? NeutralColor;
}

/** The colour of a player's name and marker. */
export function playerColor(player: LivePlayer, rule: number | null): string {
  if (player.isSpectator) {
    return SpectatorColor;
  }

  return rule !== null && !isTeamRule(rule) ? NeutralColor : teamColor(player.team);
}

/** The fill of a player's name plate. */
export function plateColor(player: LivePlayer, rule: number | null): string {
  const isTeams = !player.isSpectator && (rule === null || isTeamRule(rule));

  return (isTeams && player.team !== null ? PlateColors[player.team] : undefined) ?? NeutralPlateColor;
}

/** The fill of a side's half of the score. */
export function sideColor(team: number): string {
  return PlateColors[team] ?? NeutralPlateColor;
}

/** The colour of a name in a feed line, as its side was when the line was written. */
export function personColor(person: LivePerson, game: LiveGame): string {
  const { rule } = game.room;

  return rule !== null && !isTeamRule(rule) ? NeutralColor : teamColor(person.team);
}
