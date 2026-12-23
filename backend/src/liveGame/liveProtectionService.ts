import { LifeState } from './actorStateUtils.js';

/** How long nobody can hurt a player who has just come into play. */
const ProtectionMilliseconds = 5_000;

/** What ends it early, by the client's own lists: aiming, a throw or a hold, and these motions. */
const EndingActions = new Set([0x01, 0x02, 0x03, 0x14, 0x17, 0x1b, 0x1d, 0x2d, 0x34, 0x39]);
const EndingMotions = new Set([0x013, 0x045, 0x046, 0x04b, 0x0f9, 0x11b, 0x133, 0x2c2, 0x2c5, 0x2c6, 0x2d1, 0x2d7]);
const ActionMask = 0x3f;

/** Who has just come into play and cannot be hurt yet, whom the game draws transparent. */
export class LiveProtectionService {
  private readonly lives = new Map<number, number>();
  private readonly until = new Map<number, number>();

  clear(): void {
    this.lives.clear();
    this.until.clear();
  }

  remove(slot: number): void {
    this.lives.delete(slot);
    this.until.delete(slot);
  }

  isProtected(slot: number, now: number): boolean {
    return now < (this.until.get(slot) ?? 0);
  }

  notePosition(slot: number, life: number, motion: number, now: number): void {
    const previous = this.lives.get(slot);
    this.lives.set(slot, life);

    // Somebody first seen alive came into play before this site was watching.
    if (life === LifeState.alive && previous !== undefined && previous !== LifeState.alive) {
      this.until.set(slot, now + ProtectionMilliseconds);
    }

    if (life !== LifeState.alive || EndingMotions.has(motion)) {
      this.until.delete(slot);
    }
  }

  noteAction(slot: number, action: number): void {
    if (EndingActions.has(action & ActionMask)) {
      this.until.delete(slot);
    }
  }
}
