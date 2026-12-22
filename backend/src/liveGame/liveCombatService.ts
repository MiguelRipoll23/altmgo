import type { LiveBlow, LiveKill } from './liveRoomTypes.js';

/** How long after a blow it is still what a character went down from. */
const BlowMilliseconds = 3_000;

/** How long a kill waits for the blow behind it, which can arrive just after. */
const WaitMilliseconds = 400;

/** The same kill is written to the room more than once; copies come this close together. */
const CopyMilliseconds = 700;

/** What a hit record's first byte says about the blow, without its top bit. */
const Blows: Record<number, LiveBlow> = {
  0x11: 'bullet',
  0x12: 'headshot',
  0x13: 'blast',
  0x21: 'cqc',
  0x24: 'cqc',
  0x2d: 'stun',
  0x40: 'sleep',
  0x41: 'tranquilizer',
  0x42: 'tranquilizer',
};
const BlowMask = 0x7f;

/** A stab is written as a body shot whose weapon is the knife. */
const KnifeWeapon = 1;

/** One line of the kill feed, whose players are still their slots. */
export type Fall = Omit<LiveKill, 'type' | 'attacker' | 'victim'> & { attacker: number | null; victim: number };

/** A room just joined is written as it stands, and who is down in it did not just fall. */
const ArrivalMilliseconds = 1_500;

type Hit = { attacker: number; weapon: number; blow: LiveBlow; at: number };

type Pending = {
  attacker: number | null;
  /** Who had hold of the victim, for a hold that knocks out without a blow. */
  grappler: number | null;
  victim: number;
  outcome: LiveKill['outcome'];
  at: number;
};

/**
 * Turns hits and falls into the lines of the kill feed.
 *
 * The game's kill feed names two players and nothing else. How and with what is in the
 * hit records, which the shooter's client writes for every blow, so each line is the feed's
 * two players joined with the last blow the victim took. A knock-out has no feed of its
 * own and is told by the victim's stamina and condition.
 */
export class LiveCombatService {
  private readonly hits = new Map<number, Hit>();
  private readonly told = new Map<string, number>();
  private pending: Pending[] = [];
  private joinedAt = 0;

  constructor(private readonly publish: (fall: Fall) => void) {}

  clear(): void {
    this.hits.clear();
    this.told.clear();
    this.pending = [];
  }

  /** Starts on a room that is about to be written from its beginning. */
  join(now: number): void {
    this.clear();
    this.joinedAt = now;
  }

  lastHitAt(victim: number): number {
    return this.hits.get(victim)?.at ?? 0;
  }

  noteHit(victim: number, body: Buffer, now: number): void {
    if (body.length < 5) {
      return;
    }

    const weapon = body.readUInt8(4);
    const blow = Blows[body.readUInt8(0) & BlowMask] ?? 'unknown';

    this.hits.set(victim, {
      attacker: body.readUInt16LE(2) & 0x1f,
      weapon,
      blow: blow === 'bullet' && weapon === KnifeWeapon ? 'knife' : blow,
      at: now,
    });
  }

  noteKill(attacker: number | null, victim: number, now: number): void {
    this.note({ attacker, grappler: null, victim, outcome: 'kill', at: now });
  }

  noteKnockOut(victim: number, grappler: number | null, isAsleep: boolean, now: number): void {
    this.note({ attacker: null, grappler, victim, outcome: isAsleep ? 'sleep' : 'stun', at: now });
  }

  /** Tells the falls whose blow has arrived, or has been waited for long enough. */
  tick(now: number): void {
    const waiting: Pending[] = [];

    for (const fall of this.pending) {
      const hit = this.hits.get(fall.victim);
      const isExplained =
        hit !== undefined &&
        Math.abs(fall.at - hit.at) <= BlowMilliseconds &&
        (fall.attacker === null || fall.attacker === hit.attacker);

      if (!isExplained && now - fall.at < WaitMilliseconds) {
        waiting.push(fall);
        continue;
      }

      const attacker = fall.attacker ?? (isExplained ? hit.attacker : fall.grappler);
      const blow = isExplained ? hit.blow : fall.grappler === null ? 'unknown' : 'cqc';
      const isSleep = fall.outcome === 'stun' && (blow === 'sleep' || blow === 'tranquilizer');

      this.publish({
        at: fall.at,
        attacker: attacker === fall.victim || attacker === 0 ? null : attacker,
        victim: fall.victim,
        weapon: isExplained ? hit.weapon : null,
        blow,
        outcome: isSleep ? 'sleep' : fall.outcome,
      });
    }

    this.pending = waiting;
  }

  private note(fall: Pending): void {
    const key = `${fall.outcome === 'kill' ? 'kill' : 'down'}/${fall.victim}`;

    if (fall.at - this.joinedAt < ArrivalMilliseconds || fall.at - (this.told.get(key) ?? -Infinity) < CopyMilliseconds) {
      return;
    }

    this.told.set(key, fall.at);
    this.pending.push(fall);
  }
}
