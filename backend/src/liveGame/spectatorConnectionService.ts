import { createHmac, randomBytes } from 'node:crypto';
import { createSocket, type Socket } from 'node:dgram';
import { MaximumContentBytes, PreHandshakeKey, openFrame, sealFrame } from './frameCryptoUtils.js';
import { expandLzss } from './lzssUtils.js';
import {
  HandshakeType,
  KeepAliveType,
  LeaveType,
  answerTo,
  isAnswer,
  isSequenced,
  readRecords,
  recordBytes,
  streamOf,
  wantsAnswer,
  writeRecords,
  type GameplayRecord,
} from './recordCodecUtils.js';
import { RecordOrderService } from './recordOrderService.js';

/** Where a gameplay server is listening. */
export type GameplayEndpoint = { host: string; port: number };

/** What the connection tells the room it feeds. */
export type SpectatorConnectionHandlers = {
  onRecord: (record: GameplayRecord) => void;
  /** The server accepted this backend, or stopped being heard from. */
  onWatching: (watching: boolean) => void;
};

/** The record only a spectator and its server exchange, and its first bytes. */
export const SpectatorType = 0x17f0;
export const SpectatorResetOperation = 0x00;
export const SpectatorChatOperation = 0x01;
const SpectatorProofOperation = 0x10;

/** Names this peer a spectator in the handshake, and signs that it is this backend. */
const SpectatorMode = 0x5350;
const ProofLabel = 'mgo2-external-spectator';

/** Every module of the game puts this in its handshake. */
const HandshakeMagic = 0x4d258ab7;
const HandshakeCapability = 2;
const HandshakeBytes = 16;

const TickMilliseconds = 250;
const KeepAliveMilliseconds = 1_000;
const HandshakeMilliseconds = 1_000;

/** A server not heard from for this long is joined again from the start. */
const SilenceMilliseconds = 10_000;

/** Distance from the expected counter past which its top bit is the compression mark. */
const CompressedDistance = 0x4000;

/** The most records kept while the server's first reset is on its way. */
const MaximumHeld = 5_000;

type Session = {
  counterBase: number;
  key: number | null;
  nextCounter: number;
  expectedCounter: number;
  lastHeardAt: number;
  lastSentAt: number;
  order: RecordOrderService;
  proof: GameplayRecord | null;
  /** Records read before the room reset that opens the watch; `null` once it came. */
  held: GameplayRecord[] | null;
};

/**
 * One UDP connection to a gameplay server, made the way a player's client makes it.
 *
 * It shakes hands, derives the session key, answers every record that wants an answer and
 * keeps itself alive, and it reads frames encrypted and compressed exactly as a player is
 * sent them. What sets it apart is the handshake's mode: the server never seats it, so no
 * player sees it and no place is taken. The server then asks for proof that it is this
 * backend, which is an HMAC of both sides' counters under the shared service key.
 */
export class SpectatorConnectionService {
  private readonly socket: Socket = createSocket('udp4');
  private readonly timer: NodeJS.Timeout;
  private session = openSession();
  private isWatching = false;
  private isClosed = false;

  constructor(
    private readonly endpoint: GameplayEndpoint,
    private readonly serviceKey: string,
    private readonly handlers: SpectatorConnectionHandlers,
  ) {
    this.socket.on('message', (datagram, remote) => {
      if (remote.port === this.endpoint.port) {
        this.receive(datagram);
      }
    });
    // An unreachable server is reported here and is retried by the tick like a silent one.
    this.socket.on('error', (error) => console.warn(`live game socket: ${error.message}`));
    this.timer = setInterval(() => this.tick(), TickMilliseconds);
    this.shakeHands();
  }

  close(): void {
    if (this.isClosed) {
      return;
    }

    clearInterval(this.timer);

    if (this.session.key !== null) {
      this.send([{ type: LeaveType, ordinal: 0, body: Buffer.alloc(0) }]);
    }

    this.isClosed = true;
    // The leave notice is still on its way out of the socket.
    setTimeout(() => this.socket.close(), 100);
  }

  private tick(): void {
    const now = Date.now();

    if (now - this.session.lastHeardAt > SilenceMilliseconds) {
      this.setWatching(false);
      this.session = openSession();
      this.shakeHands();
      return;
    }

    if (this.session.key === null) {
      if (now - this.session.lastSentAt >= HandshakeMilliseconds) {
        this.shakeHands();
      }

      return;
    }

    this.deliver(this.session.order.skipHoles(now));

    if (now - this.session.lastSentAt >= KeepAliveMilliseconds) {
      const beat: GameplayRecord[] = [{ type: KeepAliveType, ordinal: 0, body: Buffer.alloc(0) }];
      this.send(this.session.proof === null ? beat : [...beat, this.session.proof]);
    }
  }

  private shakeHands(): void {
    const body = Buffer.alloc(HandshakeBytes);
    body.writeUInt32LE(this.session.counterBase, 0);
    body.writeUInt32LE(this.session.counterBase, 4);
    body.writeUInt32LE(HandshakeMagic, 8);
    body.writeUInt8(HandshakeCapability, 12);
    body.writeUInt16LE(SpectatorMode, 13);
    this.send([{ type: HandshakeType, ordinal: 0, body }]);
  }

  private receive(datagram: Buffer): void {
    const { session } = this;
    const keyed = session.key === null ? null : openFrame(datagram, session.key);

    if (keyed !== null) {
      session.lastHeardAt = Date.now();
      this.read(this.recordsOf(keyed.counter, keyed.content));
      return;
    }

    const open = openFrame(datagram, PreHandshakeKey);

    if (open !== null && session.key === null) {
      session.lastHeardAt = Date.now();
      const handshake = readRecords(open.content).find((record) => record.type === HandshakeType);

      if (handshake !== undefined && handshake.body.length >= 8) {
        this.prove(handshake.body.readUInt32LE(4), open.counter);
      }
    }
  }

  /** Derives the session key from the host's counter and signs in as this backend. */
  private prove(hostCounterBase: number, hostCounter: number): void {
    const { session } = this;
    session.key = (session.counterBase ^ hostCounterBase) >>> 0;
    session.expectedCounter = (hostCounter + 1) & 0xffff;
    const signed = Buffer.alloc(8);
    signed.writeUInt32LE(session.counterBase, 0);
    signed.writeUInt32LE(hostCounterBase, 4);
    const proof = createHmac('sha256', this.serviceKey).update(ProofLabel, 'ascii').update(signed).digest();
    session.proof = {
      type: SpectatorType,
      ordinal: 0,
      body: Buffer.concat([Buffer.from([SpectatorProofOperation]), proof]),
    };
    this.send([session.proof]);
  }

  /**
   * Reads a frame's records. A compressed frame has the top bit of its counter turned
   * over, which only shows as a counter half a turn away from the one expected next.
   */
  private recordsOf(rawCounter: number, content: Buffer): GameplayRecord[] {
    const { session } = this;
    const distance = ((rawCounter - session.expectedCounter) << 16) >> 16;
    const isCompressed = distance >= CompressedDistance || distance < -CompressedDistance;
    const counter = isCompressed ? rawCounter ^ 0x8000 : rawCounter;

    if (((counter - session.expectedCounter) & 0xffff) < 0x8000) {
      session.expectedCounter = (counter + 1) & 0xffff;
    }

    return readRecords(isCompressed ? expandLzss(content) : content);
  }

  private read(records: GameplayRecord[]): void {
    const { session } = this;
    const now = Date.now();
    const answers: GameplayRecord[] = [];
    const ready: GameplayRecord[] = [];

    for (const record of records) {
      if (isAnswer(record.type)) {
        if (streamOf(record.type) === streamOf(SpectatorType)) {
          session.proof = null;
        }
      } else if (wantsAnswer(record.type)) {
        answers.push(answerTo(record));
        ready.push(...session.order.accept(record, now));
      } else if (!isSequenced(record.type)) {
        ready.push(record);
      }
    }

    this.send(answers);
    this.deliver(ready);
  }

  /**
   * Hands records on, once the server has said where the room starts. The reset travels in
   * its own stream, so if its frame is lost the room it opens can arrive ahead of it.
   */
  private deliver(records: GameplayRecord[]): void {
    const { session } = this;

    for (const record of records) {
      if (session.held === null) {
        this.handlers.onRecord(record);
      } else if (record.type === SpectatorType && record.body[0] === SpectatorResetOperation) {
        const { held } = session;
        session.held = null;
        this.setWatching(true);
        this.handlers.onRecord(record);
        held.forEach((early) => this.handlers.onRecord(early));
      } else if (session.held.length < MaximumHeld) {
        session.held.push(record);
      }
    }
  }

  private setWatching(watching: boolean): void {
    if (this.isWatching !== watching) {
      this.isWatching = watching;
      this.handlers.onWatching(watching);
    }
  }

  /** Writes records in as few frames as hold them. */
  private send(records: GameplayRecord[]): void {
    let frame: GameplayRecord[] = [];
    let size = 0;

    for (const record of records) {
      if (size + recordBytes(record) > MaximumContentBytes) {
        this.sendFrame(frame);
        frame = [];
        size = 0;
      }

      frame.push(record);
      size += recordBytes(record);
    }

    if (frame.length > 0) {
      this.sendFrame(frame);
    }
  }

  private sendFrame(records: GameplayRecord[]): void {
    if (this.isClosed) {
      return;
    }

    const { session } = this;
    const sealed = sealFrame(writeRecords(records), session.nextCounter, session.key ?? PreHandshakeKey);
    session.nextCounter = (session.nextCounter + 1) & 0xffff;
    session.lastSentAt = Date.now();
    this.socket.send(sealed, this.endpoint.port, this.endpoint.host);
  }
}

function openSession(): Session {
  const counterBase = randomBytes(4).readUInt32LE(0);

  return {
    counterBase,
    key: null,
    nextCounter: 0,
    expectedCounter: 0,
    lastHeardAt: Date.now(),
    lastSentAt: 0,
    order: new RecordOrderService(),
    proof: null,
    held: [],
  };
}
