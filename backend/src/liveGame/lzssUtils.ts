/** Size of the window a repeat is copied from. */
const RingBytes = 512;

/** The most one frame's content expands to. */
const MaximumOutputBytes = 2048;

/** Bits of a literal, of a repeat's place in the window and of its length. */
const LiteralBits = 8;
const OffsetBits = 9;
const LengthBits = 4;

/** Added to the length a repeat states, since a shorter one would not be worth writing. */
const ShortestRepeat = 2;

/**
 * Expands a compressed frame's content.
 *
 * Bits are read from the top of each byte. A set bit is followed by a literal byte, a
 * clear one by a repeat out of the window; a repeat from place zero ends the stream. A
 * stream that runs out before that is abandoned whole, as the game's own reader does.
 */
export function expandLzss(source: Buffer): Buffer {
  const output: number[] = [];
  const ring = new Uint8Array(RingBytes);
  const totalBits = source.length * 8;
  let position = 0;
  let writeIndex = 1;

  function read(count: number): number {
    let value = 0;

    for (let index = 0; index < count; index++, position++) {
      value = (value << 1) | ((source.readUInt8(position >> 3) >> (7 - (position & 7))) & 1);
    }

    return value;
  }

  function write(value: number): void {
    output.push(value);
    ring[writeIndex++ % RingBytes] = value;
  }

  while (position < totalBits && output.length < MaximumOutputBytes) {
    const isLiteral = read(1) === 1;

    if (position + (isLiteral ? LiteralBits : OffsetBits) > totalBits) {
      return Buffer.alloc(0);
    }

    if (isLiteral) {
      write(read(LiteralBits));
      continue;
    }

    const offset = read(OffsetBits);

    if (offset === 0) {
      return Buffer.from(output);
    }

    if (position + LengthBits > totalBits) {
      return Buffer.alloc(0);
    }

    const length = read(LengthBits) + ShortestRepeat;

    for (let index = 0; index < length && output.length < MaximumOutputBytes; index++) {
      write(ring[(offset + index) % RingBytes] ?? 0);
    }
  }

  return output.length >= MaximumOutputBytes ? Buffer.from(output) : Buffer.alloc(0);
}
