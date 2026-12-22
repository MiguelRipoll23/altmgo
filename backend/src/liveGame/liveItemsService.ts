import type { LiveItem, StagePoint } from './liveRoomTypes.js';
import { readStagePoint } from './liveObjectivesService.js';

/** The first byte of the four records one object is written as. */
const ObjectRecord = { head: 0, item: 1, position: 2 } as const;

/** Above this state an object is taken, spent or removed. */
const PlacedState = 3;
const StateShift = 5;

/** Actions of a placed object that say it lies there; the lower ones are a peer's requests. */
const FirstPublishedAction = 4;

/** Slots an object's identifier can name as its owner. */
const OwnerShift = 11;

type Lying = { item: number | null; place: StagePoint | null };

/**
 * What lies on the ground: item boxes, dropped weapons, and the traps and bombs players
 * set down. Both channels write an object as a head followed by its item and its place,
 * and the followers do not repeat which object they are about.
 */
export class LiveItemsService {
  private readonly objects = new Map<string, Lying>();
  private readonly current = new Map<number, string>();

  clear(): void {
    this.objects.clear();
    this.current.clear();
  }

  list(deviceFamily: number): LiveItem[] {
    return [...this.objects].flatMap(([id, { item, place }]) => {
      if (item === null || place === null) {
        return [];
      }

      const [family, identifier] = id.split('/').map(Number);

      return [
        {
          id,
          item,
          ...place,
          owner: (identifier ?? 0) >> OwnerShift || null,
          isDevice: family === deviceFamily,
        },
      ];
    });
  }

  note(family: number, body: Buffer): void {
    if (body[0] === ObjectRecord.head) {
      this.noteHead(family, body);
      return;
    }

    const id = this.current.get(family);
    const object = id === undefined ? undefined : this.objects.get(id);

    if (object === undefined) {
      return;
    }

    if (body[0] === ObjectRecord.item && body.length >= 2) {
      object.item = body.readUInt8(1);
    } else if (body[0] === ObjectRecord.position && body.length >= 7) {
      object.place = readStagePoint(body, 1);
    }
  }

  private noteHead(family: number, body: Buffer): void {
    this.current.delete(family);
    const event = body[1] ?? 0;

    // A head of zeroes only says the channel is alive.
    if (body.length < 6 || event === 0) {
      return;
    }

    const id = `${family}/${body.readUInt16LE(2)}`;

    if (event >> StateShift > PlacedState) {
      this.objects.delete(id);
      return;
    }

    if ((event & 0x1f) >= FirstPublishedAction) {
      this.objects.set(id, this.objects.get(id) ?? { item: null, place: null });
      this.current.set(family, id);
    }
  }
}
