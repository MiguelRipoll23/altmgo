import type { LivePosture } from './liveRoomTypes.js';

/** The head byte's stance, which is its upper three bits. */
const Stance = {
  lying: 0,
  standing: 1,
  ready: 2,
  floor: 3,
  prone: 4,
  lowering: 5,
  knocked: 6,
  recovering: 7,
} as const;

/** Pose bits around the animation: the full gait and whether the body moves. */
const GaitBit = 0x80;
const MovingBit = 0x01;
const AnimationMask = 0x7e;

/**
 * Animations that name what the body does whatever its stance.
 *
 * They were identified from the recordings of the server repository's action captures,
 * one recording per action, and carry the name of the action that was recorded.
 */
const AnimationNames: Record<number, string> = {
  0x03: 'Slammed to the ground',
  0x04: 'Slammed to the ground',
  0x12: 'Switching weapon',
  0x18: 'Striking with weapon',
  0x19: 'Striking with weapon',
  0x1a: 'Staggering (stunned)',
  0x1b: 'Thrown to the ground',
  0x1c: 'Sleeping',
  0x1e: 'Stunned by knife',
  0x1f: 'Punching',
  0x20: 'Holding (CQC)',
  0x21: 'Choking (CQC)',
  0x23: 'Holding (CQC)',
  0x24: 'Choking (CQC)',
  0x25: 'Finishing (CQC)',
  0x2a: 'Dragging (CQC)',
  0x2b: 'Dragging (CQC)',
  0x30: 'Reading a magazine',
  0x33: 'Being thrown (CQC)',
  0x35: 'Being choked (CQC)',
  0x36: 'Held in a choke (CQC)',
  0x37: 'Grabbed (CQC)',
  0x3a: 'Thrown (CQC)',
};

/** Actions of the state record that name what the hands do. */
const ActionNames: Record<number, string> = {
  0x0a: 'Placing a device',
  0x0b: 'Reloading',
  0x14: 'Readying a throw',
  0x16: 'Throwing',
  0x17: 'Holding (CQC)',
  0x18: 'Striking (CQC)',
  0x19: 'Finishing (CQC)',
  0x1a: 'Throwing (CQC)',
};

/** What only the character with the hold plays: the hold itself, the choke and the throw. */
const GrapplingAnimations = new Set([0x20, 0x21, 0x23, 0x24, 0x25, 0x2a, 0x2b]);
const GrapplingActions = new Set([0x17, 0x18, 0x19, 0x1a]);

const ActionMask = 0x3f;
const FiringActions = new Set([0x04, 0x06, 0x07]);
const AimAction = 0x02;
const AimAnimation = 0x02;

/** How far an evasion is told from a hit: a hit's record comes this close before it. */
const HitReactionMilliseconds = 1_500;

/** Everything a character's state is read from. */
export type ActorReading = {
  head: number;
  pose: number;
  action: number;
  isAlive: boolean;
  isBoxed: boolean;
  condition: 'stunned' | 'asleep' | null;
  /** The floor body a client writes once the ragdoll has the character. */
  isRagdoll: boolean;
  /** The evasion the client says it is playing, `null` when none. */
  maneuver: string | null;
  /** How the ragdoll fell: along the way it faces, or to a side. */
  fall: 'forward' | 'backward' | 'lateral' | null;
  isMoving: boolean;
  /** The last blow that landed on it, in the clock `now` is in. */
  hitAt: number;
  now: number;
};

/** Whether a character has hold of another. */
export function isGrappling(pose: number, action: number): boolean {
  return GrapplingAnimations.has(animationOf(pose)) || GrapplingActions.has(action & ActionMask);
}

export function isFiringAction(action: number): boolean {
  return FiringActions.has(action & ActionMask);
}

/** How a body is held, which is what the map draws. */
export function postureOf(reading: ActorReading): LivePosture {
  const stance = reading.head >> 5;

  if (!reading.isAlive || reading.isRagdoll || reading.condition !== null || stance === Stance.lying) {
    return 'down';
  }

  if (stance === Stance.floor) {
    // The same head is a slow walk at full height once the body moves.
    return (reading.pose & MovingBit) === 0 ? 'prone' : 'standing';
  }

  if (stance === Stance.prone) {
    return 'prone';
  }

  if (reading.isBoxed || stance === Stance.lowering) {
    return 'crouching';
  }

  return stance === Stance.ready && (reading.pose & MovingBit) === 0 && !isUpright(reading) ? 'crouching' : 'standing';
}

/** Names what a character is doing, from the most telling record to the least. */
export function stateNameOf(reading: ActorReading): string {
  const stance = reading.head >> 5;

  if (reading.isRagdoll || !reading.isAlive) {
    return ragdollName(reading);
  }

  if (reading.condition === 'asleep') {
    return 'Sleeping';
  }

  if (reading.isBoxed) {
    return reading.isMoving ? 'Moving in a box' : 'Hiding in a box';
  }

  if (reading.maneuver !== null) {
    return reading.maneuver;
  }

  const animation = animationOf(reading.pose);
  const action = reading.action & ActionMask;
  const named = AnimationNames[animation];

  if (named !== undefined) {
    return named;
  }

  if (reading.condition === 'stunned') {
    return 'Stunned';
  }

  if (ActionNames[action] !== undefined) {
    return ActionNames[action];
  }

  const movement = movementName(stance, reading);

  if (isFiringAction(reading.action)) {
    return `${movement}, shooting`;
  }

  return action === AimAction || animation === AimAnimation ? `${movement}, aiming` : movement;
}

function ragdollName({ fall, isAlive }: ActorReading): string {
  const direction = fall === null ? '' : `${fall} `;

  return isAlive ? `Knocked out (${direction}ragdoll)` : `Dead (${direction}ragdoll)`;
}

function movementName(stance: number, reading: ActorReading): string {
  const { pose, isMoving } = reading;
  const wantsToMove = (pose & MovingBit) !== 0;

  switch (stance) {
    case Stance.lying:
      return 'Lying down';
    case Stance.ready:
      if (!wantsToMove) {
        return isUpright(reading) ? 'Standing' : 'Crouching';
      }

      return (pose & GaitBit) !== 0 ? 'Running' : 'Walking';
    case Stance.floor:
      return wantsToMove ? 'Walking slowly' : 'Lying prone';
    case Stance.prone:
      return wantsToMove ? 'Crawling' : 'Lying prone';
    case Stance.lowering:
      return 'Going prone';
    case Stance.knocked:
      if (reading.now - reading.hitAt < HitReactionMilliseconds) {
        return 'Staggered by a hit';
      }

      return 'Getting up';
    case Stance.recovering:
      return 'Getting up';
    default:
      return isMoving ? 'Walking' : 'Standing';
  }
}

/** The ready stance at rest is a crouch, unless an animation is holding the body up. */
function isUpright({ pose }: ActorReading): boolean {
  return animationOf(pose) !== 0;
}

/**
 * The animation in a pose byte. Its values were recorded with the moving bit in place,
 * so the odd ones include it; only the plain gaits are the bit alone.
 */
function animationOf(pose: number): number {
  const value = pose & (AnimationMask | MovingBit);

  return value === MovingBit ? 0 : value;
}

/** Pose byte of the long body a forward roll is written as, and of the other evasions. */
const RollPose = 0x02;
const EvasionPose = 0x03;

/**
 * The evasions by the third byte of their body. The recordings of the side flip and the
 * back-step tell them apart: each moves the character a quarter turn from where it faces.
 */
const EvasionNames: Record<number, string> = {
  1: 'Diving forward',
  2: 'Side flip (left)',
  3: 'Back-step',
  4: 'Side flip (right)',
};

/** The evasion a 38-byte position body is written for. */
export function maneuverOf(pose: number, direction: number): string | null {
  return pose === RollPose ? 'Forward roll' : pose === EvasionPose ? (EvasionNames[direction] ?? 'Evading') : null;
}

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
