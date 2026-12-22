/** One record of a frame. */
export type GameplayRecord = {
  type: number;
  /** The record's number in its stream, or what kind of value a tick record carries. */
  ordinal: number;
  body: Buffer;
};

/** Identifier bits: numbered in its stream, a two-byte length, an answer, a timed one. */
const SequencedBit = 0x1000;
const LongLengthBit = 0x2000;
const AnswerBit = 0x4000;
const TimedBit = 0x8000;

/** Identifier bit that differs between two rounds' streams of the same record. */
const GenerationBit = 0x0800;

export const HandshakeType = 0x1000;
export const KeepAliveType = 0x5000;
export const LeaveType = 0x0001;

/** The record's identifier with everything that does not say what it is taken off. */
export function familyOf(type: number): number {
  return type & ~(TimedBit | LongLengthBit | GenerationBit);
}

/** The stream a sequenced record is numbered in. */
export function streamOf(type: number): number {
  return type & 0x0fff;
}

export function isSequenced(type: number): boolean {
  return (type & SequencedBit) !== 0;
}

export function isAnswer(type: number): boolean {
  return (type & AnswerBit) !== 0;
}

/** Whether the sender repeats this record until it is answered. */
export function wantsAnswer(type: number): boolean {
  return isSequenced(type) && !isAnswer(type) && (type & ~TimedBit) !== HandshakeType;
}

/** The answer to a record: its own identifier and number, with one byte when it was timed. */
export function answerTo(record: GameplayRecord): GameplayRecord {
  return {
    type: (record.type & ~LongLengthBit) | AnswerBit,
    ordinal: record.ordinal,
    body: Buffer.alloc((record.type & TimedBit) === 0 ? 0 : 1),
  };
}

/** Bytes a record takes in a frame. */
export function recordBytes(record: GameplayRecord): number {
  return 4 + record.body.length;
}

export function writeRecords(records: GameplayRecord[]): Buffer {
  return Buffer.concat(
    records.flatMap((record) => {
      const header = Buffer.alloc(4);
      header.writeUInt16LE(record.type, 0);
      header.writeUInt8(record.body.length + (isSequenced(record.type) ? 0 : 1), 2);
      header.writeUInt8(record.ordinal, 3);

      return [header, record.body];
    }),
  );
}

/** Reads a frame's records, stopping at one whose length runs past the end. */
export function readRecords(content: Buffer): GameplayRecord[] {
  const records: GameplayRecord[] = [];
  let offset = 0;

  while (offset + 4 <= content.length) {
    const type = content.readUInt16LE(offset);
    const isLong = (type & LongLengthBit) !== 0;
    const start = offset + (isLong ? 5 : 4);

    if (start > content.length) {
      break;
    }

    const declared = isLong ? content.readUInt16LE(offset + 2) : content.readUInt8(offset + 2);
    const length = isSequenced(type) ? declared : declared - 1;

    if (length < 0 || start + length > content.length) {
      break;
    }

    records.push({
      type,
      ordinal: content.readUInt8(start - 1),
      body: content.subarray(start, start + length),
    });
    offset = start + length;
  }

  return records;
}
