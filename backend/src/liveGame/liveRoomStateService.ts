import type { LiveClock, LivePhase, LiveRoom } from './liveRoomTypes.js';
import { RoomField, RoundCountFields, SingleRoundRule, readRotation, type RotationEntry } from './roomSettingsUtils.js';

/** What the room's phase byte means to somebody watching. */
const Phases: Record<number, LivePhase> = {
  0: 'starting',
  1: 'starting',
  2: 'briefing',
  3: 'round',
  4: 'round',
  5: 'round',
  6: 'ended',
  7: 'starting',
};
/** The phase of a round with one player in it, whose clock is held. */
const SoloPhase = 3;

const EmptyRoom: LiveRoom = {
  phase: 'waiting',
  rule: null,
  map: null,
  rotationIndex: 0,
  rotationLength: 0,
  maximumPlayers: 0,
  roundSeconds: null,
  roundCount: null,
  tickets: [null, null],
  roundsWon: [0, 0],
  captureClocks: [null, null],
  dogTags: null,
  destabilizers: null,
};

/** What is being played: the phase, the rotation's entry, the tickets and the clock. */
export class LiveRoomStateService {
  private current: LiveRoom = EmptyRoom;
  private rotation: RotationEntry[] = [];
  private roundSeconds: Buffer | null = null;
  private readonly roundCounts = new Map<number, number>();
  private clock: (LiveClock & { at: number }) | null = null;
  private isSolo = false;

  get room(): LiveRoom {
    return this.current;
  }

  clear(): void {
    this.current = EmptyRoom;
    this.rotation = [];
    this.roundSeconds = null;
    this.roundCounts.clear();
    this.clock = null;
    this.isSolo = false;
  }

  setCaptureClock(team: 0 | 1, seconds: number | null): void {
    const captureClocks: LiveRoom['captureClocks'] = [...this.current.captureClocks];
    captureClocks[team] = seconds;
    this.current = { ...this.current, captureClocks };
  }

  /** Takes the fields a room state transfer carried; the others stay as they were. */
  noteFields(fields: Map<number, Buffer>, now: number): void {
    const rotation = fields.get(RoomField.rotation);
    const byteOf = (field: number, otherwise: number) => fields.get(field)?.readUInt8(0) ?? otherwise;
    const ticketsOf = (field: number, otherwise: number | null) =>
      fields.get(field)?.readUInt16LE(0) ?? otherwise;

    if (rotation !== undefined) {
      this.rotation = readRotation(rotation);
    }

    this.roundSeconds = fields.get(RoomField.roundSeconds) ?? this.roundSeconds;

    for (const [rule, field] of Object.entries(RoundCountFields)) {
      const count = fields.get(field)?.readUInt8(0);

      if (count !== undefined) {
        this.roundCounts.set(Number(rule), count);
      }
    }

    const phase = fields.get(RoomField.phase)?.readUInt8(0);
    const rotationIndex = byteOf(RoomField.rotationIndex, this.current.rotationIndex);
    const entry = this.rotation[rotationIndex];

    if (phase !== undefined) {
      this.isSolo = phase === SoloPhase;
    }

    const rule = entry?.rule ?? this.current.rule;
    const left = this.secondsLeft(now);

    this.current = {
      ...this.current,
      phase: phase === undefined ? this.current.phase : (Phases[phase] ?? this.current.phase),
      rule,
      map: entry?.map ?? this.current.map,
      rotationIndex,
      rotationLength: this.rotation.length,
      roundSeconds: this.roundSecondsOf(rule),
      roundCount: this.roundCountOf(rule),
      maximumPlayers: byteOf(RoomField.maximumPlayers, this.current.maximumPlayers),
      tickets: [
        ticketsOf(RoomField.firstTeamTickets, this.current.tickets[0]),
        ticketsOf(RoomField.secondTeamTickets, this.current.tickets[1]),
      ],
      roundsWon: [
        byteOf(RoomField.firstTeamRoundsWon, this.current.roundsWon[0]),
        byteOf(RoomField.secondTeamRoundsWon, this.current.roundsWon[1]),
      ],
    };

    // The clock goes on from where it stood, or stops there.
    if (left !== null) {
      this.setClock(left, now);
    }
  }

  setClock(seconds: number, now: number): void {
    this.clock = { seconds, isRunning: this.isClockRunning(), at: now };
  }

  /** The clock at this moment. */
  readClock(now: number): LiveClock | null {
    const left = this.secondsLeft(now);

    return left === null || this.clock === null
      ? null
      : { seconds: Math.ceil(left), isRunning: this.clock.isRunning };
  }

  /** The room writes its clock every few seconds, and it runs on between. */
  private secondsLeft(now: number): number | null {
    if (this.clock === null) {
      return null;
    }

    const { seconds, isRunning, at } = this.clock;

    return Math.max(0, isRunning ? seconds - (now - at) / 1_000 : seconds);
  }

  private roundCountOf(rule: number | null): number | null {
    return rule === null ? null : rule === SingleRoundRule ? 1 : (this.roundCounts.get(rule) ?? null);
  }

  private roundSecondsOf(rule: number | null): number | null {
    const offset = (rule ?? 0) * 2;

    return rule === null || this.roundSeconds === null || offset + 2 > this.roundSeconds.length
      ? null
      : this.roundSeconds.readUInt16LE(offset);
  }

  private isClockRunning(): boolean {
    return this.current.phase === 'briefing' || (this.current.phase === 'round' && !this.isSolo);
  }
}
