import { Motion, isGrapplingMotion } from './actorMotionUtils.js';
import {
  fallOf,
  isFiringAction,
  LifeState,
  postureOf,
  readStateWord,
  stateNameOf,
  type ActorReading,
} from './actorStateUtils.js';
import type { LiveCombatService } from './liveCombatService.js';
import { LiveProtectionService } from './liveProtectionService.js';
import type { LiveActor, StagePoint } from './liveRoomTypes.js';
import { SlotCount } from './livePlayersService.js';
import type { GameplayRecord } from './recordCodecUtils.js';

/** A slot's channels start here and are ten apart, one round's 0x0800 above the other's. */
const FirstStateChannel = 0x43;
const ChannelsPerSlot = 10;
const ChannelMask = 0x07ff;

/** Which channel of a slot carries a value, counted from its state, by the value's class. */
const Channel = { damage: -3, state: 0, vitals: 1, position: 2, weapon: 4, aim: 6 } as const;
const ChannelByClass = [
  Channel.damage,
  Channel.state,
  Channel.position,
  Channel.vitals,
  Channel.weapon,
  Channel.aim,
  Channel.weapon,
];
const ConditionClass = 6;

/** Where the coordinates sit in each length of position body; the rest are other data. */
const CoordinateOffsets: Record<number, number> = { 16: 6, 17: 6, 18: 6, 32: 22, 38: 28, 44: 34, 45: 34, 66: 56 };
const RagdollBytes = 32;

const MaximumVitals = 250;
const BoxFlag = 0x09;
const StunnedCondition = 0xa1;
const SleepKind = 0x03;
const ConditionKindMask = 0x07;

/** The shot's flash outlasts the record that says it, which is a single beat. */
const FiringMilliseconds = 250;

/** A hold reaches this far, in tenths of a stage unit, and is remembered this long. */
const GrappleReach = 250;
const GrappleMilliseconds = 3_000;

type Actor = StagePoint & {
  isPlaced: boolean;
  heading: number;
  life: number;
  motion: number;
  isRunning: boolean;
  direction: number;
  action: number;
  isRagdoll: boolean;
  fall: ActorReading['fall'];
  /** Where the character stood and faced as the ragdoll took it. */
  fallFrom: { x: number; z: number; heading: number } | null;
  firedAt: number;
  grappledAt: number;
  health: number;
  stamina: number;
  weapon: number | null;
  isHolstered: boolean;
  ammunition: number | null;
  isBoxed: boolean;
  condition: 'stunned' | 'asleep' | null;
  isKnockedOut: boolean;
  aim: StagePoint | null;
};

/** What every player's body is doing, from the records its client writes each tick. */
export class LiveActorsService {
  private readonly actors = new Map<number, Actor>();
  private readonly protection = new LiveProtectionService();
  private sopLinks = new Map<number, number>();

  constructor(private readonly combat: LiveCombatService) {}

  clear(): void {
    this.actors.clear();
    this.protection.clear();
    this.sopLinks.clear();
  }

  remove(slot: number): void {
    this.actors.delete(slot);
    this.protection.remove(slot);
  }

  setSopLinks(sopLinks: Map<number, number>): void {
    this.sopLinks = sopLinks;
  }

  positionOf(slot: number): StagePoint | null {
    const actor = this.actors.get(slot);

    return actor?.isPlaced ? { x: actor.x, y: actor.y, z: actor.z } : null;
  }

  list(isSeated: (slot: number) => boolean, isLinkDown: (slot: number) => boolean, now: number): LiveActor[] {
    return [...this.actors]
      .filter(([slot, actor]) => actor.isPlaced && isSeated(slot))
      .sort(([left], [right]) => left - right)
      .map(([slot, actor]) => {
        const reading: ActorReading = {
          motion: actor.motion,
          isRunning: actor.isRunning,
          direction: actor.direction,
          action: actor.action,
          // Health is given back before the body stands up, which is when the player is back.
          isAlive: actor.health > 0 && actor.life !== LifeState.dead,
          isBoxed: actor.isBoxed,
          condition: actor.condition,
          isRagdoll: actor.isRagdoll,
          fall: actor.fall,
        };

        return {
          slot,
          x: actor.x,
          y: actor.y,
          z: actor.z,
          heading: actor.heading,
          posture: postureOf(reading),
          state: stateNameOf(reading),
          isAlive: reading.isAlive,
          health: percentOf(actor.health),
          stamina: percentOf(actor.stamina),
          weapon: actor.weapon,
          isHolstered: actor.isHolstered,
          ammunition: actor.ammunition,
          isBoxed: actor.isBoxed,
          isFiring: reading.isAlive && now - actor.firedAt < FiringMilliseconds,
          condition: actor.condition,
          isProtected: reading.isAlive && this.protection.isProtected(slot, now),
          sopLink: reading.isAlive && !isLinkDown(slot) ? (this.sopLinks.get(slot) ?? null) : null,
          aim: actor.aim,
        };
      });
  }

  /** Reads one tick record, when it is a player's. */
  note(record: GameplayRecord, now: number): void {
    const channel = ChannelByClass[record.ordinal];

    if (channel === undefined) {
      return;
    }

    const place = (record.type & ChannelMask) - FirstStateChannel - channel;
    const slot = place / ChannelsPerSlot;

    if (!Number.isInteger(slot) || slot < 0 || slot >= SlotCount) {
      return;
    }

    const { body } = record;

    if (channel === Channel.damage) {
      this.combat.noteHit(slot, body, now);
      return;
    }

    const actor = this.actorOf(slot);

    switch (channel) {
      case Channel.state:
        this.noteState(slot, actor, body, now);
        break;
      case Channel.position:
        this.notePosition(slot, actor, body, now);
        break;
      case Channel.vitals:
        this.noteVitals(slot, actor, body, now);
        break;
      case Channel.aim:
        actor.aim = body.length >= 6 ? readPoint(body, 0) : actor.aim;
        break;
      case Channel.weapon:
        if (record.ordinal === ConditionClass) {
          this.noteCondition(slot, actor, body, now);
        } else if (body.length >= 5) {
          actor.isBoxed = body.readUInt8(0) === BoxFlag;
          this.noteWeapon(actor, body.readUInt8(1));
          actor.ammunition = body.readUInt8(4);
        }
        break;
    }
  }

  private noteState(slot: number, actor: Actor, body: Buffer, now: number): void {
    if (body.length < 3) {
      return;
    }

    actor.action = body.readUInt8(0);
    this.protection.noteAction(slot, actor.action);

    if (body.readUInt8(2) !== 0 || isFiringAction(actor.action)) {
      actor.firedAt = now;
    }
  }

  private notePosition(slot: number, actor: Actor, body: Buffer, now: number): void {
    const offset = CoordinateOffsets[body.length];

    if (offset === undefined) {
      return;
    }

    const point = readPoint(body, offset);
    const wasRagdoll = actor.isRagdoll;
    actor.isRagdoll = body.length === RagdollBytes;

    if (actor.isRagdoll && !wasRagdoll) {
      actor.fallFrom = actor.isPlaced ? { x: actor.x, z: actor.z, heading: actor.heading } : null;
    } else if (!actor.isRagdoll) {
      actor.fallFrom = null;
      actor.fall = null;
    }

    Object.assign(actor, point);
    actor.isPlaced = true;
    Object.assign(actor, readStateWord(body.readUInt16LE(0)));
    actor.direction = body.readUInt8(2);
    actor.heading = body.readUInt16LE(offset + 6);
    this.protection.notePosition(slot, actor.life, actor.motion, now);

    if (isGrapplingMotion(actor.motion)) {
      actor.grappledAt = now;
    }

    if (actor.fallFrom !== null) {
      const { x, z, heading } = actor.fallFrom;
      actor.fall = fallOf(point.x - x, point.z - z, heading);
    }
  }

  /** Bare hands are written as no weapon at all, and the one put away is still carried. */
  private noteWeapon(actor: Actor, weapon: number): void {
    actor.isHolstered = weapon === 0;
    actor.weapon = weapon === 0 ? actor.weapon : weapon;
  }

  private noteVitals(slot: number, actor: Actor, body: Buffer, now: number): void {
    if (body.length < 2) {
      return;
    }

    const stamina = body.readUInt8(1);
    actor.health = body.readUInt8(0);

    if (stamina === 0 && actor.stamina > 0 && actor.health > 0) {
      this.knockOut(slot, actor, now);
    }

    actor.stamina = stamina;
    actor.isKnockedOut &&= actor.condition !== null || stamina === 0;
  }

  private noteCondition(slot: number, actor: Actor, body: Buffer, now: number): void {
    const value = body[0] ?? 0;
    actor.condition =
      value === StunnedCondition ? 'stunned' : (value & ConditionKindMask) === SleepKind ? 'asleep' : null;

    if (actor.condition !== null && actor.health > 0) {
      this.knockOut(slot, actor, now);
    } else if (actor.condition === null) {
      actor.isKnockedOut = false;
    }
  }

  private knockOut(slot: number, actor: Actor, now: number): void {
    if (!actor.isKnockedOut) {
      actor.isKnockedOut = true;
      this.combat.noteKnockOut(slot, this.grapplerOf(slot, actor, now), actor.condition === 'asleep', now);
    }
  }

  /** Who had hold of somebody: a choke knocks out without writing a blow. */
  private grapplerOf(slot: number, victim: Actor, now: number): number | null {
    const reachable = [...this.actors]
      .filter(([other, actor]) => other !== slot && now - actor.grappledAt < GrappleMilliseconds)
      .map(([other, actor]) => ({ other, distance: Math.hypot(actor.x - victim.x, actor.z - victim.z) }))
      .filter(({ distance }) => distance <= GrappleReach)
      .sort((left, right) => left.distance - right.distance);

    return reachable[0]?.other ?? null;
  }

  private actorOf(slot: number): Actor {
    let actor = this.actors.get(slot);

    if (actor === undefined) {
      actor = {
        x: 0,
        y: 0,
        z: 0,
        isPlaced: false,
        heading: 0,
        life: LifeState.alive,
        motion: Motion.stand,
        isRunning: false,
        direction: 0,
        action: 0,
        isRagdoll: false,
        fall: null,
        fallFrom: null,
        firedAt: 0,
        grappledAt: 0,
        health: MaximumVitals,
        stamina: MaximumVitals,
        weapon: null,
        isHolstered: false,
        ammunition: null,
        isBoxed: false,
        condition: null,
        isKnockedOut: false,
        aim: null,
      };
      this.actors.set(slot, actor);
    }

    return actor;
  }
}

function readPoint(body: Buffer, offset: number): StagePoint {
  return { x: body.readInt16LE(offset), y: body.readInt16LE(offset + 2), z: body.readInt16LE(offset + 4) };
}

function percentOf(value: number): number {
  return Math.min(100, Math.ceil((value * 100) / MaximumVitals));
}
