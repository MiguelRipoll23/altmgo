import type { LivePosture } from './liveRoomTypes.js';

/** Motions other parts of the live view ask for by name. */
export const Motion = {
  stand: 0x001,
  evade: 0x018,
} as const;

type Description = { name: string; posture?: LivePosture };

const crouching = (name: string): Description => ({ name, posture: 'crouching' });
const prone = (name: string): Description => ({ name, posture: 'prone' });
const down = (name: string): Description => ({ name, posture: 'down' });

/**
 * What each motion shows, by the number the position record carries. They are the protocol
 * documentation's player motions; one that is not listed is named by its group below.
 */
const Motions: Record<number, Description> = {
  0x001: { name: 'Standing' },
  0x002: crouching('Crouching'),
  0x003: prone('Lying prone'),
  0x004: prone('Lying prone'),
  0x005: prone('Going prone'),
  0x006: crouching('Getting up'),
  0x007: { name: 'Getting up' },
  0x008: crouching('Getting up'),
  0x009: { name: 'Getting up' },
  0x00a: { name: 'Walking' },
  0x00b: crouching('Walking crouched'),
  0x00c: prone('Crawling'),
  0x00e: { name: 'Walking, aiming' },
  0x00f: crouching('Walking crouched, aiming'),
  0x010: down('Rolling onto the back'),
  0x013: crouching('Forward roll'),
  0x014: { name: 'Forward roll' },
  0x015: prone('Forward roll'),
  0x018: { name: 'Evading' },
  0x019: { name: 'Evading' },
  0x01b: down('Lying on the back'),
  0x01c: down('Thrown to the ground'),
  0x01d: down('Rolling onto the back'),
  0x01e: down('Crawling on the back'),
  0x020: prone('Turning over'),
  0x022: down('Crawling on the back'),
  0x02e: { name: 'Firing a heavy weapon' },
  0x02f: crouching('Firing a heavy weapon'),
  0x030: prone('Thrown by a blast'),
  0x031: down('Thrown by a blast'),
  0x03f: { name: 'Linking SOP' },
  0x040: { name: 'Linking SOP' },
  0x041: { name: 'Linking SOP' },
  0x046: crouching('Placing a device'),
  0x047: crouching('Placing a device'),
  0x048: crouching('Placing a device'),
  0x04f: { name: 'Detonating C4' },
  0x055: crouching('Taking cover'),
  0x059: crouching('In cover'),
  0x05a: crouching('In cover'),
  0x05d: crouching('Leaving cover'),
  0x062: { name: 'Leaning out of cover' },
  0x090: { name: 'Falling' },
  0x091: { name: 'Landing' },
  0x092: { name: 'Landing hard' },
  0x0be: crouching('Staggered by a hit'),
  0x0c0: prone('Staggered by a hit'),
  0x0c1: down('Staggered by a hit'),
  0x0c2: down('Knocked over'),
  0x0c5: down('Thrown by a blast'),
  0x0ca: down('Knocked over'),
  0x0d1: down('Dead'),
  0x0d3: down('Falling stunned'),
  0x0d4: down('Falling stunned'),
  0x0d6: down('Stunned by a throw'),
  0x0d7: down('Stunned'),
  0x0d8: down('Stunned'),
  0x0da: down('Coming round'),
  0x0db: down('Coming round'),
  0x0dc: down('Falling asleep'),
  0x0dd: down('Falling asleep'),
  0x0e0: down('Sleeping'),
  0x0e4: down('Waking up'),
  0x0e6: { name: 'Reacting to smoke' },
  0x0ef: { name: 'Stunned by knife' },
  0x0f0: crouching('Stunned by knife'),
  0x0fa: { name: 'Punching' },
  0x0fc: { name: 'Throwing (CQC)' },
  0x103: { name: 'Holding (CQC)' },
  0x105: { name: 'Letting go (CQC)' },
  0x10a: { name: 'Finishing (CQC)' },
  0x10d: { name: 'Choking (CQC)' },
  0x10e: { name: 'Choking (CQC)' },
  0x11b: crouching('Grabbing (CQC)'),
  0x11c: crouching('Throwing (CQC)'),
  0x11d: crouching('Grabbing (CQC)'),
  0x11e: crouching('Grabbing (CQC)'),
  0x11f: crouching('Holding (CQC)'),
  0x120: crouching('Letting go (CQC)'),
  0x127: crouching('Choking (CQC)'),
  0x128: crouching('Choking (CQC)'),
  0x133: { name: 'Striking with weapon' },
  0x135: { name: 'Striking with weapon' },
  0x13d: { name: 'Shaking down an enemy' },
  0x141: { name: 'Shaking down an enemy' },
  0x144: crouching('Hiding in a box'),
  0x145: crouching('Moving in a box'),
  0x146: crouching('Hiding in a box'),
  0x14d: { name: 'Leaving a box' },
  0x14e: { name: 'Leaving a box' },
  0x157: { name: 'Lifting a body' },
  0x15a: { name: 'Putting a body down' },
  0x182: { name: 'Drawn to a magazine' },
  0x183: { name: 'Drawn to a magazine' },
  0x199: down('Being thrown (CQC)'),
  0x1a8: { name: 'Being choked (CQC)' },
  0x1b0: crouching('Grabbed (CQC)'),
  0x1b1: crouching('Grabbed (CQC)'),
  0x1b2: crouching('Held (CQC)'),
  0x1b4: crouching('Let go (CQC)'),
  0x1b7: crouching('Being choked (CQC)'),
  0x1b8: crouching('Being choked (CQC)'),
  0x1c4: { name: 'Struck (CQC)' },
};

/** The run each of the client's plug-ins has of the numbers, and what it stands for. */
const Groups: { first: number; last: number; name: string; posture?: LivePosture }[] = [
  { first: 0x050, last: 0x052, name: 'Waking or searching somebody', posture: 'crouching' },
  { first: 0x053, last: 0x08d, name: 'In cover' },
  { first: 0x08e, last: 0x099, name: 'Climbing' },
  { first: 0x09a, last: 0x0a9, name: 'On a ladder' },
  { first: 0x0aa, last: 0x0bb, name: 'Hanging from an edge' },
  { first: 0x0bc, last: 0x0f2, name: 'Staggered by a hit' },
  { first: 0x0f9, last: 0x143, name: 'Grabbing (CQC)' },
  { first: 0x144, last: 0x14e, name: 'Hiding in a box', posture: 'crouching' },
  { first: 0x154, last: 0x15a, name: 'Carrying a body' },
  { first: 0x15f, last: 0x178, name: 'In the water' },
  { first: 0x182, last: 0x188, name: 'Reading a magazine', posture: 'crouching' },
  { first: 0x199, last: 0x1cc, name: 'Held (CQC)' },
  { first: 0x1cd, last: 0x1d3, name: 'Being carried', posture: 'down' },
  { first: 0x1d4, last: 0x1de, name: 'On a catapult' },
  { first: 0x1df, last: 0x1ea, name: 'Holding up an enemy' },
  { first: 0x1eb, last: 0x1f2, name: 'Surrendering' },
  { first: 0x211, last: 0x219, name: 'At a mounted weapon' },
];

/** What only the character with the hold plays: the grab, the hold, the choke and the throw. */
const FirstGrapple = 0x0fc;
const LastGrapple = 0x12f;

/** What a motion shows, or `null` for one that says nothing about it. */
export function describeMotion(motion: number): Description | null {
  return Motions[motion] ?? Groups.find(({ first, last }) => motion >= first && motion <= last) ?? null;
}

/** Whether the motion is a character with hold of another. */
export function isGrapplingMotion(motion: number): boolean {
  return motion >= FirstGrapple && motion <= LastGrapple;
}
