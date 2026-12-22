import { ruleName } from '../gameModes';
import type { LivePhase, LivePlayer, LiveRoom } from './liveGameTypes';

/** What the page calls each thing a room can be doing. */
export const PhaseLabels: Record<LivePhase, string> = {
  waiting: 'Waiting for players',
  briefing: 'Briefing',
  starting: 'Starting',
  round: 'In progress',
  ended: 'Round over',
};

/** Rules a dedicated server plays that the games list has no name for. */
const DedicatedRuleNames: Record<number, string> = {
  12: 'Stealth Deathmatch',
  13: 'Interval',
  15: 'Solo Capture',
  16: 'Race',
};

export function liveRuleName(rule: number): string {
  return DedicatedRuleNames[rule] ?? ruleName(rule);
}

/** The short name the game heads its score with. */
const RuleInitials: Record<number, string> = {
  0: 'DM',
  1: 'TDM',
  2: 'RES',
  3: 'CAP',
  4: 'SNE',
  5: 'BASE',
  6: 'BOMB',
  7: 'TSNE',
  12: 'SDM',
  13: 'INT',
  15: 'SCAP',
  16: 'RACE',
};

export function ruleInitials(rule: number): string {
  return RuleInitials[rule] ?? liveRuleName(rule);
}

/** A number of the game's screens, which are filled out with zeros to one width. */
export function padded(value: number, digits = 2): string {
  return String(value).padStart(digits, '0');
}

/** The round being played, counted from the ones already won. */
export function roundNumber({ phase, roundsWon: [blue, red], roundCount }: LiveRoom): number {
  const next = blue + red + (phase === 'ended' ? 0 : 1);

  return Math.max(1, roundCount === null ? next : Math.min(next, roundCount));
}

/** Roles of the third side in Sneaking. */
const RoleNames: Record<number, string> = { 0: 'Snake', 1: 'Mk. II' };

export function roleName(player: LivePlayer): string | null {
  return player.role === null ? null : (RoleNames[player.role] ?? 'Unique');
}

/**
 * The ping a link quality stands for on the site's gauge. The game measures a connection
 * from 100 down to 0 and shows it in steps, so each quarter is one bar.
 */
export function linkQualityPing(linkQuality: number): number {
  return linkQuality >= 75 ? 50 : linkQuality >= 50 ? 100 : linkQuality >= 25 ? 200 : 300;
}
