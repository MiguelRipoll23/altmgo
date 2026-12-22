import { createHash } from 'node:crypto';

/** Chain key of a frame sent before either side knows the other's counter base. */
export const PreHandshakeKey = 0x87103c2f;

/** Constant the tail digest is keyed with, combined with the session key once there is one. */
const TailDigestKey = 0x2b58de69;

/** The generator the frame counter and the header positions are derived with. */
const GeneratorMultiplier = 0x5d588b65;

/** Bytes of the counter in front of a frame, and of the digest behind it. */
const HeaderBytes = 2;
const TailBytes = 10;

/** The largest datagram the game writes. */
export const MaximumFrameBytes = 512;

/** What a frame can carry between its counter and its digest. */
export const MaximumContentBytes = MaximumFrameBytes - HeaderBytes - TailBytes;

/** A frame whose digest verified, with its content still as it was sent. */
export type OpenedFrame = { counter: number; content: Buffer };

/**
 * Encrypts one frame the way the game does: the content is chained to its own plain
 * text, the chained bytes are signed, and the counter is hidden last.
 */
export function sealFrame(content: Buffer, counter: number, key: number): Buffer {
  const frame = Buffer.alloc(HeaderBytes + content.length + TailBytes);
  frame.writeUInt16LE(counter, 0);
  content.copy(frame, HeaderBytes);
  applyChain(frame, counter, key, true);
  tailDigest(frame.subarray(0, frame.length - TailBytes), key).copy(frame, frame.length - TailBytes);
  scrambleHeader(frame);

  return frame;
}

/** Decrypts one datagram, or answers `null` when its digest was not made with this key. */
export function openFrame(datagram: Buffer, key: number): OpenedFrame | null {
  if (datagram.length < HeaderBytes + TailBytes || datagram.length > MaximumFrameBytes) {
    return null;
  }

  const frame = Buffer.from(datagram);
  unscrambleHeader(frame);
  const contentEnd = frame.length - TailBytes;

  if (!tailDigest(frame.subarray(0, contentEnd), key).equals(frame.subarray(contentEnd))) {
    return null;
  }

  const counter = frame.readUInt16LE(0);
  applyChain(frame, counter, key, false);

  return { counter, content: frame.subarray(HeaderBytes, contentEnd) };
}

function nextGenerated(value: number): number {
  return (Math.imul(value, GeneratorMultiplier) + 1) >>> 0;
}

/**
 * Runs the exclusive-or chain over the content. Every word moves the chain on by its
 * plain value, so both directions need the plain word and differ only in which side of
 * the operation it is on.
 */
function applyChain(frame: Buffer, counter: number, key: number, sealing: boolean): void {
  let chain = (nextGenerated(counter & 0x7fff) ^ key) >>> 0;
  const end = frame.length - TailBytes;

  for (let offset = HeaderBytes; offset < end; offset += 4) {
    const size = Math.min(4, end - offset);
    const word = frame.readUIntLE(offset, size);
    const mask = size === 4 ? 0xffffffff : 2 ** (8 * size) - 1;
    const other = ((word ^ chain) & mask) >>> 0;
    frame.writeUIntLE(other, offset, size);
    chain = (chain + (sealing ? word : other)) >>> 0;
  }
}

/** The ten bytes that sign a frame: a keyed MD5 of a keyed MD5, folded to length. */
function tailDigest(signed: Buffer, key: number): Buffer {
  const digestKey = Buffer.alloc(4);
  digestKey.writeUInt32LE(key === PreHandshakeKey ? TailDigestKey : (key ^ TailDigestKey) >>> 0);
  const first = createHash('md5').update(digestKey).update(signed).digest();
  const second = createHash('md5').update(digestKey).update(first).digest();
  const tail = Buffer.from(second.subarray(0, TailBytes));

  for (let index = 0; index < second.length - TailBytes; index++) {
    tail[index] = second.readUInt8(index) ^ second.readUInt8(TailBytes + index);
  }

  return tail;
}

/** The four positions the counter's bytes are hidden with, which follow from the length alone. */
function headerPositions(length: number): [number, number, number, number] {
  const first = nextGenerated(length);
  const second = nextGenerated(first);
  const third = nextGenerated(second);
  const fourth = nextGenerated(third);
  const span = length - HeaderBytes;

  return [
    ((first >>> 16) % span) + HeaderBytes,
    ((second >>> 16) % span) + HeaderBytes,
    (third >>> 16) % length,
    (fourth >>> 16) % length,
  ];
}

function scrambleHeader(frame: Buffer): void {
  const [firstMask, secondMask, firstPlace, secondPlace] = headerPositions(frame.length);
  mask(frame, 0, firstMask);
  mask(frame, 1, secondMask);
  swap(frame, 0, firstPlace);
  swap(frame, 1, secondPlace);
}

function unscrambleHeader(frame: Buffer): void {
  const [firstMask, secondMask, firstPlace, secondPlace] = headerPositions(frame.length);
  swap(frame, 1, secondPlace);
  swap(frame, 0, firstPlace);
  mask(frame, 1, secondMask);
  mask(frame, 0, firstMask);
}

function mask(frame: Buffer, target: number, source: number): void {
  frame[target] = frame.readUInt8(target) ^ frame.readUInt8(source);
}

function swap(frame: Buffer, left: number, right: number): void {
  const kept = frame.readUInt8(left);
  frame[left] = frame.readUInt8(right);
  frame[right] = kept;
}
