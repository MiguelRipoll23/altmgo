import { streamOf, type GameplayRecord } from './recordCodecUtils.js';

/** How long a missing record is waited for before the ones behind it are read. */
const HoleMilliseconds = 3_000;

/** The most records kept behind a missing one. */
const MaximumWaiting = 128;

/** A number further ahead than this is an old record rather than a new one. */
const HalfRange = 128;

type Stream = { next: number; waiting: Map<number, GameplayRecord>; holeSince: number };

/**
 * Puts the sequenced records back in the order they were written.
 *
 * Each stream is numbered on its own, from zero and one byte wide. A record that was
 * lost arrives again later, so the ones that overtook it wait for it; a copy of a record
 * already read is dropped.
 */
export class RecordOrderService {
  private readonly streams = new Map<number, Stream>();

  /** Takes one record and answers those that can be read now, in order. */
  accept(record: GameplayRecord, now: number): GameplayRecord[] {
    const key = streamOf(record.type);
    let stream = this.streams.get(key);

    if (stream === undefined) {
      stream = { next: 0, waiting: new Map(), holeSince: 0 };
      this.streams.set(key, stream);
    }

    if (((record.ordinal - stream.next) & 0xff) >= HalfRange) {
      return [];
    }

    if (stream.waiting.size === 0) {
      stream.holeSince = now;
    }

    stream.waiting.set(record.ordinal, record);

    return drain(stream, now);
  }

  /** Gives up on records that have been missing for too long. */
  skipHoles(now: number): GameplayRecord[] {
    const released: GameplayRecord[] = [];

    for (const stream of this.streams.values()) {
      if (
        stream.waiting.size === 0 ||
        (now - stream.holeSince < HoleMilliseconds && stream.waiting.size < MaximumWaiting)
      ) {
        continue;
      }

      const from = stream.next;
      const nearest = [...stream.waiting.keys()].sort(
        (left, right) => ((left - from) & 0xff) - ((right - from) & 0xff),
      )[0];

      stream.next = nearest ?? stream.next;
      released.push(...drain(stream, now));
    }

    return released;
  }
}

function drain(stream: Stream, now: number): GameplayRecord[] {
  const ready: GameplayRecord[] = [];

  for (;;) {
    const record = stream.waiting.get(stream.next);

    if (record === undefined) {
      break;
    }

    stream.waiting.delete(stream.next);
    stream.next = (stream.next + 1) & 0xff;
    stream.holeSince = now;
    ready.push(record);
  }

  return ready;
}
