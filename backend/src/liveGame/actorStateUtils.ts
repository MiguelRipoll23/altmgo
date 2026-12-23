import { Motion, describeMotion } from './actorMotionUtils.js';
import type { LivePosture } from './liveRoomTypes.js';

/** What the state word of a position record says of a character's life. */
export const LifeState = { notInPlay: 0, alive: 1, dead: 2 } as const;

const LifeMask = 0x07;
const MotionShift = 5;
const MotionMask = 0x3ff;
const RunningBit = 0x8000;

/** Actions of the state record that name what the hands do while the body moves. */
const ActionNames: Record<number, string> = {
  0x0a: 'Placing a device',
  0x0b: 'Reloading',
  0x14: 'Readying a throw',
  0x16: 'Throwing',
};

const ActionMask = 0x3f;
const FiringActions = new Set([0x04, 0x06, 0x07]);
const AimAction = 0x02;

/** The motions the hands act over: standing, crouching, lying, walking and running. */
const LastPlainMotion = 0x00f;

/** The directions an evasion takes, and what the character then does. */
const EvasionNames: Record<number, string> = {
  1: 'Diving forward',
  2: 'Side flip (left)',
  3: 'Back-step',
  4: 'Side flip (right)',
};

/** The first two bytes of a position record. */
export type StateWord = { life: number; motion: number; isRunning: boolean };

/** Everything a character's state is read from. */
export type ActorReading = {
  motion: number;
  isRunning: boolean;
  /** Which way an evasion goes. */
  direction: number;
  action: number;
  isAlive: boolean;
  isBoxed: boolean;
  condition: 'stunned' | 'asleep' | null;
  /** The floor body a client writes once the ragdoll has the character. */
  isRagdoll: boolean;
  /** How the ragdoll fell: along the way it faces, or to a side. */
  fall: 'forward' | 'backward' | 'lateral' | null;
};

export function readStateWord(word: number): StateWord {
  return {
    life: word & LifeMask,
    motion: (word >> MotionShift) & MotionMask,
    isRunning: (word & RunningBit) !== 0,
  };
}

export function isFiringAction(action: number): boolean {
  return FiringActions.has(action & ActionMask);
}

/** How a body is held, which is what the map draws. */
export function postureOf(reading: ActorReading): LivePosture {
  if (!reading.isAlive || reading.isRagdoll) {
    return 'down';
  }

  return describeMotion(reading.motion)?.posture ?? (reading.isBoxed ? 'crouching' : 'standing');
}

/** Names what a character is doing, from the most telling record to the least. */
export function stateNameOf(reading: ActorReading): string {
  if (reading.isRagdoll || !reading.isAlive) {
    return ragdollName(reading);
  }

  const { motion, direction, action } = reading;
  const movement = movementName(reading);

  if (motion === Motion.evade) {
    return EvasionNames[direction] ?? movement;
  }

  if (motion > LastPlainMotion) {
    return movement;
  }

  const hands = ActionNames[action & ActionMask];

  if (hands !== undefined) {
    return hands;
  }

  if (isFiringAction(action)) {
    return `${movement.replace(', aiming', '')}, shooting`;
  }

  return (action & ActionMask) === AimAction && !movement.endsWith('aiming') ? `${movement}, aiming` : movement;
}

function movementName({ motion, isRunning, isBoxed, condition }: ActorReading): string {
  const name = describeMotion(motion)?.name;

  if (name === undefined) {
    // A motion nobody has named still has what the character's other records say of it.
    return condition === 'asleep' ? 'Sleeping' : condition === 'stunned' ? 'Stunned' : isBoxed ? 'Hiding in a box' : 'Moving';
  }

  return isRunning && motion <= LastPlainMotion ? name.replace('Walking', 'Running') : name;
}

function ragdollName({ fall, isAlive }: ActorReading): string {
  const direction = fall === null ? '' : `, fell ${FallNames[fall]}`;

  return `${isAlive ? 'Thrown by a blast' : 'Dead'}${direction}`;
}

const FallNames = { forward: 'forwards', backward: 'backwards', lateral: 'sideways' } as const;

/** The furthest a body falls while still being called a fall on the spot, in tenths. */
const ShortFall = 4;

/**
 * Which way a ragdoll fell, told by where it came to rest against where the character
 * was facing: the client writes the body's place and no direction of its own.
 */
export function fallOf(deltaX: number, deltaZ: number, heading: number): ActorReading['fall'] {
  if (Math.hypot(deltaX, deltaZ) < ShortFall) {
    return null;
  }

  const facing = (heading / 65_536) * 2 * Math.PI;
  const along = Math.cos(Math.atan2(deltaX, deltaZ) - facing);

  return along > Math.SQRT1_2 ? 'forward' : along < -Math.SQRT1_2 ? 'backward' : 'lateral';
}
