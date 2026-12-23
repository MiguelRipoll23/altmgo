/**
 * What each preset radio phrase says, by its number.
 *
 * The numbers are the client's voice tags (`PR01` onwards), whose names give the meaning
 * — `PR05_ROGER`, `PR17_UNDERFIRE` — and the words here are written from those names.
 */
const Phrases = [
  'Go!',
  'Enemy spotted!',
  'Cover me!',
  'Wait!',
  'Roger that.',
  'Follow me!',
  'Negative.',
  'Clear!',
  'Target spotted!',
  'Stick together!',
  'Pull out!',
  'Hide!',
  'Sorry!',
  'Good job!',
  'Good luck!',
  'Come on!',
  'Under fire!',
  'Flank them!',
  'Grenade!',
  '?',
  'Climb up!',
  'Climb up here!',
  'Attack!',
  'Taking fire!',
  'Need reinforcements!',
  '…',
  'All clear.',
  'Come here!',
  'I’ll cover you.',
  'Argh…',
  'Well…',
  'Goodbye!',
  'See you!',
  'Quitting.',
  'Thanks!',
  'Buying in.',
  'Oh no…',
  'I heard a noise.',
  'Nobody here.',
  'Found an enemy!',
  'Toilet break.',
  'Recording.',
  'I’m home!',
  'Welcome back!',
  'Link up!',
  'Reloading!',
  'Congratulations!',
  'Goal!',
  'Run!',
  'Counting down…',
  'Start!',
  'It’s over.',
  'Ha ha ha!',
  'Ha ha!',
  'Kerotan!',
  'GA-KO!',
  'Base 1!',
  'Base 2!',
  'Base 3!',
  'Base 4!',
  'Base 5!',
  'Eyes up!',
  'Eyes down!',
  'Watch out for traps!',
  'Watch out for boxes!',
];

/** The words of a radio phrase, or its number when it is one nobody has named. */
export function radioPhrase(macro: number): string {
  return Phrases[macro - 1] ?? `Radio ${macro}`;
}

/** What the objective feed says a player did. */
const ObjectiveEvents: Record<number, string> = {
  0x00: 'has captured the target!',
  0x01: 'has dropped the target!',
  0x02: 'has placed the target!',
  0x0c: 'has taken the bomb!',
  0x0d: 'has dropped the bomb!',
  0x0e: 'has planted the bomb!',
  0x0f: 'has removed the bomb!',
  0x10: 'has destroyed the bomb!',
  0x12: 'has reached the goal!',
};

/** The words of an objective event, or `null` for one with nothing to tell. */
export function objectiveEvent(event: number): string | null {
  return ObjectiveEvents[event] ?? null;
}

/** What an announcement of the HUD channel says a player did, by its type. */
const Announcements: Record<number, string> = {
  0x13: 'has bought an SOP destabilizer!',
  0x15: 'has planted an SOP destabilizer!',
  0x16: 'went down carrying an SOP destabilizer!',
};

/** The words of an announcement, or `null` for one with nothing to tell. */
export function announcement(type: number): string | null {
  return Announcements[type] ?? null;
}
