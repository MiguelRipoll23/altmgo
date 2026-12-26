import { KnownMaps } from './maps';

/**
 * The dedicated servers' game settings as the edit page works with them.
 *
 * The game server stores two of them as text in its own configuration format —
 * the rotation (`TDM@Blood Bath:DREBIN, CAP@Coppertown Conflict`) and the seventeen-word
 * rule timer bank (`5,2,5,2,…`) — and this module is where that text becomes rows
 * and fields and goes back again, so the page never edits either as a string.
 */

/** The fewest rounds a rotation may hold: the game server refuses a one-round game. */
export const MinimumRounds = 2;

/** The most rounds a rotation may hold: the room's reply carries sixteen. */
export const MaximumRounds = 16;

/** A round option: played normally, for Drebin points, or with headshots only. */
export type RoundOption = 'NORMAL' | 'DREBIN' | 'HEADSHOTS';

export const RoundOptions: { value: RoundOption; label: string }[] = [
  { value: 'NORMAL', label: 'Normal' },
  { value: 'DREBIN', label: 'Drebin points' },
  { value: 'HEADSHOTS', label: 'Headshots only' },
];

/** One round of the rotation. */
export type RotationRound = { rule: string; map: string; option: RoundOption };

/** Where a rule's words sit in the timer bank; absent when the bank has none. */
type BankWords = { time?: number; rounds?: number; tickets?: number };

/**
 * A rule the rotation can play, by the code the game server writes it as.
 *
 * `bank` names the rule's words in the seventeen-word timer bank, in the order
 * the lobby's game-details reply states them. `settings` are the stand-alone
 * settings that only matter while the rule is in the rotation.
 */
export type RuleDescription = {
  code: string;
  label: string;
  bank: BankWords;
  settings: string[];
  /** Offered for a new round; a rule that is not is kept only where it is already played. */
  offered: boolean;
};

export const Rules: RuleDescription[] = [
  { code: 'DM', label: 'Deathmatch', bank: { time: 9, tickets: 10 }, settings: ['deathmatchRounds'], offered: true },
  { code: 'TDM', label: 'Team Deathmatch', bank: { time: 6, rounds: 7, tickets: 8 }, settings: [], offered: true },
  { code: 'RES', label: 'Rescue Mission', bank: { time: 4, rounds: 5 }, settings: [], offered: true },
  { code: 'CAP', label: 'Capture Mission', bank: { time: 2, rounds: 3 }, settings: ['captureExtraTime'], offered: true },
  {
    code: 'SNE',
    label: 'Sneaking Mission',
    bank: { time: 0, rounds: 1 },
    settings: ['sneakingDogTags', 'snakeDefeats'],
    offered: true,
  },
  { code: 'BASE', label: 'Base Mission', bank: { time: 11, rounds: 12 }, settings: [], offered: true },
  { code: 'BOMB', label: 'Bomb Mission', bank: { time: 13, rounds: 14 }, settings: [], offered: true },
  { code: 'TSNE', label: 'Team Sneaking', bank: { time: 15, rounds: 16 }, settings: [], offered: true },
  { code: 'SDM', label: 'Stealth Deathmatch', bank: {}, settings: ['stealthDeathmatchRounds'], offered: true },
  { code: 'SCAP', label: 'Solo Capture', bank: {}, settings: ['sneakingCaptureRounds'], offered: true },
  { code: 'RACE', label: 'Race Mission', bank: {}, settings: ['raceRounds', 'checkpoints'], offered: true },
  { code: 'INTERVAL', label: 'Interval', bank: {}, settings: [], offered: false },
];

/**
 * The maps a round can be played on, by the full name the client gives each one,
 * which is also the name the game server reads in a rotation.
 */
export const Maps: string[] = KnownMaps.filter(({ map }) => map !== 0).map(({ label }) => label);

/** The host stances a normal lobby offers, as the client names them. */
export const HostStances: { value: number; label: string }[] = [
  { value: 0, label: 'Casual' },
  { value: 1, label: 'Serious' },
  { value: 2, label: 'Newbies welcome' },
  { value: 3, label: 'Everyone welcome' },
];

/** The rule a code names, matched without case as the game server does. */
export function findRule(code: string): RuleDescription | undefined {
  const wanted = code.trim().toUpperCase();
  return Rules.find((rule) => rule.code === wanted);
}

/** The options the game's Create Game screen offers for the rules that do not have all of them. */
const LimitedOptions: Record<string, RoundOption[]> = {
  SNE: ['NORMAL', 'HEADSHOTS'],
  INTERVAL: ['NORMAL'],
};

function isOptionOffered(rule: string, option: RoundOption): boolean {
  return LimitedOptions[findRule(rule)?.code ?? rule]?.includes(option) ?? true;
}

/** The options a round can choose: the ones its rule offers, which are all the game server accepts. */
export function roundOptionsFor(round: RotationRound): typeof RoundOptions {
  return RoundOptions.filter(({ value }) => isOptionOffered(round.rule, value));
}

/** The round with its option set back to normal when its rule does not offer it. */
export function withOfferedOption(round: RotationRound): RotationRound {
  return isOptionOffered(round.rule, round.option) ? round : { ...round, option: 'NORMAL' };
}

/** The rules the game never gives unique characters, whatever the room's setting says. */
const RulesWithoutUniqueCharacters = ['DM', 'SDM', 'SCAP', 'INTERVAL'];

/** Whether a round of a rule can give each team a unique character. */
export function allowsUniqueCharacters(rule: RuleDescription): boolean {
  return !RulesWithoutUniqueCharacters.includes(rule.code);
}

/** The map a name names, matched without case; anything else is kept as written. */
function canonicalMap(name: string): string {
  const wanted = name.trim().toLowerCase();
  return Maps.find((map) => map.toLowerCase() === wanted) ?? name.trim();
}

/** Reads a stored rotation into rows; a round that cannot be read is dropped. */
export function parseRotation(text: string): RotationRound[] {
  const rounds: RotationRound[] = [];

  for (const part of text.split(',')) {
    const round = part.trim();
    const at = round.lastIndexOf('@');
    if (at <= 0) {
      continue;
    }

    const colon = round.lastIndexOf(':');
    const hasOption = colon > at;
    const optionText = hasOption ? round.slice(colon + 1).trim().toUpperCase() : 'NORMAL';
    const option: RoundOption = optionText === 'DREBIN' || optionText === 'HEADSHOTS' ? optionText : 'NORMAL';

    rounds.push({
      rule: findRule(round.slice(0, at))?.code ?? round.slice(0, at).trim().toUpperCase(),
      map: canonicalMap(round.slice(at + 1, hasOption ? colon : undefined)),
      option,
    });
  }

  return rounds;
}

/** Writes rows back as the game server reads them. */
export function formatRotation(rounds: RotationRound[]): string {
  return rounds
    .map((round) => `${round.rule}@${round.map}${round.option === 'NORMAL' ? '' : `:${round.option}`}`)
    .join(', ');
}

/** The number of words the timer bank holds. */
export const TimerBankLength = 17;

/** Reads a stored timer bank; null when it is not seventeen whole numbers. */
export function parseTimerBank(text: string): number[] | null {
  const words = text.split(',').map((word) => word.trim()).filter((word) => word !== '');
  const numbers = words.map(Number);

  return numbers.length === TimerBankLength && numbers.every(Number.isInteger) ? numbers : null;
}

/** Writes a timer bank back as the game server reads it. */
export function formatTimerBank(bank: number[]): string {
  return bank.join(',');
}

/** The rules a rotation plays, once each, in the order they first appear. */
export function rulesInRotation(rounds: RotationRound[]): RuleDescription[] {
  const seen = new Set<string>();
  const rules: RuleDescription[] = [];

  for (const round of rounds) {
    const rule = findRule(round.rule);
    if (rule !== undefined && !seen.has(rule.code)) {
      seen.add(rule.code);
      rules.push(rule);
    }
  }

  return rules;
}

/** What is wrong with a rotation before it is saved, or null when nothing is. */
export function rotationProblem(rounds: RotationRound[]): string | null {
  if (rounds.length < MinimumRounds) {
    return `A game is at least ${MinimumRounds} rounds.`;
  }

  if (rounds.length > MaximumRounds) {
    return `A game is at most ${MaximumRounds} rounds.`;
  }

  return rounds.some((round) => findRule(round.rule) === undefined || round.map.trim() === '')
    ? 'Every round needs a mode and a map.'
    : null;
}
