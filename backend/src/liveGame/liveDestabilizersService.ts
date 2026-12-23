import { SlotCount } from './livePlayersService.js';
import type { LiveDestabilizer } from './liveRoomTypes.js';

/** Places of the round's shared state, one a team in each run, as a write names them. */
const FirstHolder = 0x37;
const FirstCount = 0x3b;
const TeamCount = 2;

/** What a holder's byte says when it is no slot. */
const Available = 0xff;
const Waiting = 0xfd;

/** How long a hit main base leaves its side without SOP, unless the room says otherwise. */
const OutageMilliseconds = 25_000;

type Outage = { until: number; recovered: Set<number> };

/**
 * The SOP destabilizers of Base: which side has one, and which side's SOP one took down.
 *
 * A side earns it by holding bases, one player buys it, and planting it hits the enemy's
 * main base. The outage is each client's own doing, so no record says when it is over.
 */
export class LiveDestabilizersService {
  private readonly holders: (number | null)[] = [null, null];
  private readonly counts: number[] = [0, 0];
  private readonly outages = new Map<number, Outage>();

  clear(): void {
    this.holders.fill(null);
    this.counts.fill(0);
    this.outages.clear();
  }

  list(now: number): [LiveDestabilizer, LiveDestabilizer] {
    return [this.read(0, now), this.read(1, now)];
  }

  /** Takes one value of the round's shared state, when it is one of a destabilizer. */
  noteState(place: number, value: number): void {
    if (place >= FirstHolder && place < FirstHolder + TeamCount) {
      this.holders[place - FirstHolder] = value;
    } else if (place >= FirstCount && place < FirstCount + TeamCount) {
      this.counts[place - FirstCount] = value;
    }
  }

  /** A destabilizer went off at a side's main base. */
  noteAttack(team: number, now: number): void {
    this.outages.set(team, { until: now + OutageMilliseconds, recovered: new Set() });
  }

  /** Dying gives a player SOP back before the rest of the side. */
  noteDeath(slot: number): void {
    for (const { recovered } of this.outages.values()) {
      recovered.add(slot);
    }
  }

  isLinkDown(slot: number, team: number | null, now: number): boolean {
    const outage = team === null ? undefined : this.outages.get(team);

    return outage !== undefined && now < outage.until && !outage.recovered.has(slot);
  }

  private read(team: number, now: number): LiveDestabilizer {
    const holder = this.holders[team] ?? null;
    const isSopDown = now < (this.outages.get(team)?.until ?? 0);

    if (holder !== null && holder < SlotCount) {
      return { state: 'carried', holder, secondsLeft: null, isSopDown };
    }

    if (holder === Available || holder === Waiting) {
      return { state: holder === Available ? 'available' : 'waiting', holder: null, secondsLeft: null, isSopDown };
    }

    return { state: 'unearned', holder: null, secondsLeft: holder === null ? null : (this.counts[team] ?? null), isSopDown };
  }
}
