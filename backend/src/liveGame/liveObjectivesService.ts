import type { LiveObjective, LiveObjectiveKind, StagePoint } from './liveRoomTypes.js';
import { SlotCount } from './livePlayersService.js';

/** Kinds of the stage records this reads. */
export const StageRecordKind = { baseArea: 1, teamArea: 2, customPoint: 3 } as const;

/** The task in an objective point's tag. */
const BombTask = 4;

/** Holder byte of a target put back on its point; the others past the slots leave it lying. */
const SentHome = 0xfd;

/** Gauge value at which a base changes hands. Its sign is the side: below zero team 0. */
const BaseThreshold = 38;

/** Stage units in one of the units positions are sent in here. */
const StageUnitsPerTenth = 10;

type Target = {
  kind: LiveObjectiveKind;
  home: StagePoint;
  place: StagePoint;
  holder: number | null;
};

type Area = { point: StagePoint; team: number | null; progress: number };

/**
 * What the round is played over: carried targets, the bomb, bases and each side's area.
 *
 * Where a target lies is only written when it is dropped, so one that is put down is left
 * where its carrier stood, and one sent home goes back to its point.
 */
export class LiveObjectivesService {
  private readonly targets = new Map<number, Target>();
  private readonly bases = new Map<number, Area>();
  private readonly teamAreas = new Map<number, Area>();

  constructor(private readonly positionOf: (slot: number) => StagePoint | null) {}

  clear(): void {
    this.targets.clear();
    this.bases.clear();
    this.teamAreas.clear();
  }

  list(): LiveObjective[] {
    const areas: [LiveObjectiveKind, Map<number, Area>][] = [
      ['home', this.teamAreas],
      ['base', this.bases],
    ];

    return [
      ...areas.flatMap(([kind, list]) =>
        [...list].map(([index, area]) => ({
          id: `${kind}${index}`,
          kind,
          index,
          ...area.point,
          team: area.team,
          holder: null,
          progress: kind === 'base' ? Math.round((area.progress * 100) / BaseThreshold) : null,
        })),
      ),
      ...[...this.targets].map(([index, target]) => ({
        id: `target${index}`,
        kind: target.kind,
        index,
        ...((target.holder === null ? null : this.positionOf(target.holder)) ?? target.place),
        team: null,
        holder: target.holder,
        progress: null,
      })),
    ];
  }

  noteBaseArea(body: Buffer): void {
    if (body.length >= 0x13) {
      this.bases.set(body.readUInt8(7), { point: readPackedPoint(body, 0x0b), team: null, progress: 0 });
    }
  }

  noteTeamArea(body: Buffer): void {
    if (body.length >= 0x11) {
      const team = body.readUInt8(7);
      this.teamAreas.set(team, { point: readPackedPoint(body, 9), team, progress: 0 });
    }
  }

  noteCustomPoint(body: Buffer): void {
    if (body.length < 0x0e) {
      return;
    }

    const tag = body.readUInt8(7);
    const home = { x: body.readInt16LE(8), y: body.readInt16LE(0x0a), z: body.readInt16LE(0x0c) };
    this.targets.set(tag & 0x0f, {
      kind: tag >> 4 === BombTask ? 'bomb' : 'target',
      home,
      place: home,
      holder: null,
    });
  }

  /** A record of one target's own channel: who has it, or where it fell. */
  noteTarget(index: number, body: Buffer): void {
    const target = this.targets.get(index);
    const kind = body[0];

    if (target === undefined || body.length < 2) {
      return;
    }

    if (kind === 0) {
      this.setHolder(target, body.readUInt8(1));
    } else if (kind === 1 && body.length >= 8) {
      target.holder = null;
      target.place = readStagePoint(body, 2);
    } else if (kind === 2 && body.length >= 7) {
      target.holder = null;
      target.place = readStagePoint(body, 1);
    }
  }

  /** The holder as the round's shared state keeps it, where a placed target is marked. */
  noteHolderState(index: number, value: number): void {
    const target = this.targets.get(index);

    if (target !== undefined) {
      this.setHolder(target, value);
    }
  }

  noteBaseGauge(index: number, progress: number): void {
    const base = this.bases.get(index);

    if (base === undefined) {
      return;
    }

    base.progress = Math.max(-BaseThreshold, Math.min(BaseThreshold, progress));

    if (Math.abs(progress) >= BaseThreshold) {
      base.team = progress < 0 ? 0 : 1;
    }
  }

  private setHolder(target: Target, value: number): void {
    if (value < SlotCount) {
      target.holder = value;
      return;
    }

    if (target.holder !== null) {
      target.place = this.positionOf(target.holder) ?? target.place;
      target.holder = null;
    }

    if (value === SentHome) {
      target.place = target.home;
    }
  }
}

/** Three signed 21-bit coordinates in one number, in stage units. */
function readPackedPoint(body: Buffer, offset: number): StagePoint {
  const packed = body.readBigUInt64LE(offset);
  const at = (shift: bigint) => Number(BigInt.asIntN(21, packed >> shift)) / StageUnitsPerTenth;

  return { x: Math.round(at(42n)), y: Math.round(at(21n)), z: Math.round(at(0n)) };
}

/** A point of the object channels, whose height alone is in whole stage units. */
export function readStagePoint(body: Buffer, offset: number): StagePoint {
  return {
    x: body.readInt16LE(offset),
    y: Math.round(body.readInt16LE(offset + 2) / StageUnitsPerTenth),
    z: body.readInt16LE(offset + 4),
  };
}
