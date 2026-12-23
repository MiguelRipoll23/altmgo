/**
 * Widths of the room state's 55 fields, in the order the presence map counts them.
 *
 * They are the game's own table (55 entries at 0x01229B80 in the client's image). A zero
 * is a field that only groups others and is never written itself.
 */
const FieldWidths = [
  1, 16, 48, 1, 2, 1, 1, 4, 2, 1, 1, 2, 2, 1, 1, 0, 0, 1, 1, 2, 1, 1, 2, 1, 1, 2, 1, 1, 0, 34, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1, 1, 2, 1, 1,
];

const MapOffset = 2;
const MapBytes = 7;

/** The fields this site reads, by their place in the table. */
export const RoomField = {
  phase: 0,
  rotation: 2,
  maximumPlayers: 3,
  rotationIndex: 9,
  /** Seconds a round lasts, one number per rule. */
  roundSeconds: 29,
  firstTeamRoundsWon: 17,
  firstTeamTickets: 19,
  secondTeamRoundsWon: 20,
  secondTeamTickets: 22,
} as const;

/**
 * The field with the rounds a stage is played for, by rule. The room keeps them in its own
 * order and not in the rules' (`Supervisor_HostWriteRoundsOfRule`, 0x7A7F40).
 */
export const RoundCountFields: Record<number, number> = {
  0: 38,
  1: 33,
  2: 32,
  3: 31,
  4: 30,
  5: 34,
  6: 35,
  7: 36,
  12: 39,
  14: 37,
  15: 40,
  16: 41,
};

/** Intruder states no number, because a stage of it is always one round. */
export const SingleRoundRule = 13;

/** Reads a room state transfer: a presence map, then the values of the fields it marks. */
export function readRoomFields(body: Buffer): Map<number, Buffer> {
  const fields = new Map<number, Buffer>();
  let offset = MapOffset + MapBytes;

  for (const [index, width] of FieldWidths.entries()) {
    if (width === 0 || !isMarked(body, MapOffset, index)) {
      continue;
    }

    if (offset + width > body.length) {
      break;
    }

    fields.set(index, body.subarray(offset, offset + width));
    offset += width;
  }

  return fields;
}

/** Whether a presence map starting at `offset` marks a field. */
export function isMarked(body: Buffer, offset: number, field: number): boolean {
  return ((body[offset + (field >> 3)] ?? 0) & (1 << (field & 7))) !== 0;
}

export type RotationEntry = { map: number; rule: number };

/** The rooms of a rotation, up to the first entry that names no map. */
export function readRotation(field: Buffer): RotationEntry[] {
  const entries: RotationEntry[] = [];

  for (let offset = 0; offset + 3 <= field.length; offset += 3) {
    const map = field.readUInt8(offset);

    if (map === 0 || map === 0xff) {
      break;
    }

    entries.push({ map, rule: field.readUInt8(offset + 1) });
  }

  return entries;
}
