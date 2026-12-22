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

type UniqueCharacter = { name: string; initials: string };

/** The characters of the game that are no soldier, by the role the room gives their player. */
const UniqueCharacters: Record<number, UniqueCharacter> = {
  0: { name: 'Old Snake', initials: 'OS' },
  1: { name: 'Metal Gear Mk. II', initials: 'MK2' },
  2: { name: 'Meryl Silverburgh', initials: 'MS' },
  3: { name: 'Johnny Akiba', initials: 'JA' },
  4: { name: 'Liquid Ocelot', initials: 'LO' },
  5: { name: 'Mei Ling', initials: 'ML' },
  6: { name: 'Raiden', initials: 'R' },
  9: { name: 'Vamp', initials: 'V' },
};

/** The unique character a player is in this round, `null` for a soldier. */
export function uniqueCharacter({ role }: LivePlayer): UniqueCharacter | null {
  return role === null ? null : (UniqueCharacters[role] ?? null);
}

/**
 * The ping a link quality stands for on the site's gauge. The game measures a connection
 * from 100 down to 0 and shows it in steps, so each quarter is one bar.
 */
export function linkQualityPing(linkQuality: number): number {
  return linkQuality >= 75 ? 50 : linkQuality >= 50 ? 100 : linkQuality >= 25 ? 200 : 300;
}
