import type { LiveDogTag, StagePoint } from './liveRoomTypes.js';
import { SlotCount } from './livePlayersService.js';

/** What a dog tag record says, by its first byte. The host decides each of them. */
const DogTagOperation = {
  snapshot: 0x00,
  fell: 0x01,
  removed: 0x03,
  collected: 0x04,
  pickedUp: 0x05,
  total: 0x06,
  putDown: 0x07,
} as const;

/** Bytes a tag takes in the snapshot, and what follows the last one: a count and the totals. */
const SnapshotTagBytes = 9;
const SnapshotEndBytes = 5;

type Tag = { team: number | null; holder: number | null; place: StagePoint };

/** Sneaking's dog tags: where each lies, who carries it, and how many each side has. */
export class LiveDogTagsService {
  private readonly tags = new Map<number, Tag>();
  private readonly totals = new Map<number, number>();

  constructor(
    private readonly teamOf: (slot: number) => number | null,
    private readonly positionOf: (slot: number) => StagePoint | null,
  ) {}

  clear(): void {
    this.tags.clear();
    this.totals.clear();
  }

  totalOf(team: number): number {
    return this.totals.get(team) ?? 0;
  }

  list(): LiveDogTag[] {
    return [...this.tags].map(([index, { team, holder, place }]) => ({
      index,
      team,
      holder,
      ...((holder === null ? null : this.positionOf(holder)) ?? place),
    }));
  }

  /** Reads one record, and answers who collected a tag when it says so. */
  note(body: Buffer): number | null {
    switch (body[0]) {
      case DogTagOperation.snapshot:
        this.noteSnapshot(body);
        break;
      case DogTagOperation.fell:
        if (body.length >= 10) {
          this.tags.set(body.readUInt8(2), {
            team: this.teamOf(body.readUInt8(1)),
            holder: holderOf(body.readUInt8(3)),
            place: readPoint(body, 4),
          });
        }
        break;
      case DogTagOperation.removed:
        if (body.length >= 2) {
          this.tags.delete(body.readUInt8(1));
        }
        break;
      case DogTagOperation.collected:
        return body.length >= 3 ? this.collect(body.readUInt8(1), body.readUInt8(2)) : null;
      case DogTagOperation.pickedUp: {
        const tag = body.length >= 3 ? this.tags.get(body.readUInt8(1)) : undefined;

        if (tag !== undefined) {
          tag.holder = holderOf(body.readUInt8(2));
        }
        break;
      }
      case DogTagOperation.total:
        if (body.length >= 3) {
          this.totals.set(body.readUInt8(1), body.readUInt8(2));
        }
        break;
      case DogTagOperation.putDown: {
        const tag = body.length >= 8 ? this.tags.get(body.readUInt8(1)) : undefined;

        if (tag !== undefined) {
          tag.holder = null;
          tag.place = readPoint(body, 2);
        }
        break;
      }
    }

    return null;
  }

  private collect(slot: number, index: number): number {
    const team = this.teamOf(slot);
    this.tags.delete(index);

    if (team !== null) {
      this.totals.set(team, this.totalOf(team) + 1);
    }

    return slot;
  }

  /** The whole state, as it is written to a player who joins. */
  private noteSnapshot(body: Buffer): void {
    const end = body.length - SnapshotEndBytes;

    if (end < 2) {
      return;
    }

    this.clear();

    for (let offset = 2; offset + SnapshotTagBytes <= end; offset += SnapshotTagBytes) {
      this.tags.set(body.readUInt8(offset), {
        team: body.readUInt8(offset + 1),
        holder: holderOf(body.readUInt8(offset + 2)),
        place: readPoint(body, offset + 3),
      });
    }

    for (const [team, total] of body.subarray(end + 1).entries()) {
      this.totals.set(team, total);
    }
  }
}

/** The slot carrying a tag; past the slots it lies on the ground. */
function holderOf(value: number): number | null {
  return value < SlotCount ? value : null;
}

/** All three coordinates of a tag are in tenths, its height included. */
function readPoint(body: Buffer, offset: number): StagePoint {
  return { x: body.readInt16LE(offset), y: body.readInt16LE(offset + 2), z: body.readInt16LE(offset + 4) };
}
