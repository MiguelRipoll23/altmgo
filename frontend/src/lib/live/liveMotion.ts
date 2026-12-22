import type { LiveActor } from './liveGameTypes';

/** The room is sent ten times a second; a marker takes this long to reach each update. */
const GlideMilliseconds = 130;

/** A jump this far is a respawn rather than a step, and is not glided across. */
const JumpTenths = 600;

const FullTurn = 65_536;

type Track = { fromX: number; fromZ: number; fromHeading: number; x: number; z: number; heading: number; at: number };

export type Pose = { x: number; z: number; heading: number };

/** Where each marker is drawn between two updates of the room. */
export class LiveMotion {
  private readonly tracks = new Map<number, Track>();
  private seen: LiveActor[] | null = null;

  /** Takes an update of the room, once. */
  follow(actors: LiveActor[], now: number): void {
    if (this.seen === actors) {
      return;
    }

    this.seen = actors;
    const slots = new Set(actors.map((actor) => actor.slot));

    for (const slot of [...this.tracks.keys()]) {
      if (!slots.has(slot)) {
        this.tracks.delete(slot);
      }
    }

    for (const { slot, x, z, heading } of actors) {
      const at = this.poseOf(slot, now);
      const from = at === null || Math.hypot(x - at.x, z - at.z) > JumpTenths ? { x, z, heading } : at;
      this.tracks.set(slot, { fromX: from.x, fromZ: from.z, fromHeading: from.heading, x, z, heading, at: now });
    }
  }

  poseOf(slot: number, now: number): Pose | null {
    const track = this.tracks.get(slot);

    if (track === undefined) {
      return null;
    }

    const part = Math.min(1, (now - track.at) / GlideMilliseconds);
    // The short way round, whichever side of north the two headings are on.
    const turn = ((track.heading - track.fromHeading + FullTurn * 1.5) % FullTurn) - FullTurn / 2;

    return {
      x: track.fromX + (track.x - track.fromX) * part,
      z: track.fromZ + (track.z - track.fromZ) * part,
      heading: (track.fromHeading + turn * part + FullTurn) % FullTurn,
    };
  }
}

/** A heading as a clockwise turn on the map: it counts from down the sheet towards its right. */
export function headingRotation(heading: number): number {
  return Math.PI - (heading / FullTurn) * Math.PI * 2;
}
