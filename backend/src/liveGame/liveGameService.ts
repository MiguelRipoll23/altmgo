import { readCharacterProfiles, type CharacterProfile } from './liveGameQueries.js';
import type { LiveEvent, LiveSections } from './liveRoomTypes.js';
import { LiveRoomService } from './liveRoomService.js';
import { SpectatorConnectionService, type GameplayEndpoint } from './spectatorConnectionService.js';

/** How often the room is read and its changes are written to the viewers. */
const TickMilliseconds = 100;

/** Lines of chat and of the kill feed a viewer who has just arrived is caught up with. */
const ChatHistory = 50;
const FeedHistory = 8;

/** A server that does not answer for this long is given up on, and its viewers are told. */
const GiveUpMilliseconds = 30_000;

/** Characters whose level and clan could not be read are asked for again after this. */
const ProfileRetryMilliseconds = 15_000;

type Section = keyof LiveSections | 'isWatching';

/** One message to a viewer: the parts that changed, and what happened, at this server's time. */
type LiveMessage = { now: number; sections: Partial<Record<Section, unknown>>; events: LiveEvent[] };

/** Somebody with the page open. */
export type LiveViewer = {
  /** Writes one message, and settles once it has left. */
  write: (message: string) => Promise<void>;
  end: () => void;
};

type Seat = { viewer: LiveViewer; sent: Map<Section, number>; events: LiveEvent[]; isWriting: boolean };

/**
 * One game being watched, for however many people are watching it.
 *
 * The gameplay server sees a single spectator: the room is decoded once here and each
 * viewer is sent the parts that changed since its own last message. A viewer whose
 * connection is slow misses ticks rather than holding anybody up, and catches up with
 * the newest state.
 */
export class LiveGameService {
  private readonly seats = new Set<Seat>();
  private readonly chat: LiveEvent[] = [];
  private readonly feed: LiveEvent[] = [];
  private readonly versions = new Map<Section, { version: number; text: string; value: unknown }>();
  private readonly profiles = new Map<string, CharacterProfile>();
  private readonly room = new LiveRoomService((event) => this.noteEvent(event));
  private readonly connection: SpectatorConnectionService;
  private readonly timer: NodeJS.Timeout;
  private isWatching = false;
  private lastWatchingAt = Date.now();
  private profilesAskedAt = 0;

  constructor(
    endpoint: GameplayEndpoint,
    serviceKey: string,
    private readonly onEmpty: () => void,
  ) {
    this.connection = new SpectatorConnectionService(endpoint, serviceKey, {
      onRecord: (record) => {
        try {
          this.room.note(record, Date.now());
        } catch (error) {
          // One record this build cannot read is no reason to stop showing the rest.
          console.warn(`live game: record 0x${record.type.toString(16)} was not read`, error);
        }
      },
      onWatching: (isWatching) => {
        this.isWatching = isWatching;

        if (!isWatching) {
          this.room.clear();
        }
      },
    });
    this.timer = setInterval(() => this.tick(), TickMilliseconds);
  }

  /** Seats a viewer, and answers what takes it away again. */
  join(viewer: LiveViewer): () => void {
    const seat: Seat = { viewer, sent: new Map(), events: [...this.feed, ...this.chat], isWriting: false };
    this.seats.add(seat);

    return () => {
      if (this.seats.delete(seat) && this.seats.size === 0) {
        this.close();
      }
    };
  }

  private close(): void {
    clearInterval(this.timer);
    this.connection.close();
    this.onEmpty();
  }

  private tick(): void {
    const now = Date.now();

    if (this.isWatching) {
      this.lastWatchingAt = now;
    } else if (now - this.lastWatchingAt > GiveUpMilliseconds) {
      const seats = [...this.seats];
      this.seats.clear();
      this.close();
      seats.forEach(({ viewer }) => viewer.end());
      return;
    }

    this.room.tick(now);
    const sections = this.room.sections(now);
    this.askProfiles(sections, now);
    this.noteSection('isWatching', this.isWatching);
    this.noteSection('players', sections.players.map((player) => this.withProfile(player)));
    this.noteSection('room', sections.room);
    this.noteSection('clock', sections.clock);
    this.noteSection('actors', sections.actors);
    this.noteSection('objectives', sections.objectives);
    this.noteSection('items', sections.items);
    this.noteSection('dogTags', sections.dogTags);

    for (const seat of this.seats) {
      this.writeTo(seat, now);
    }
  }

  private writeTo(seat: Seat, now: number): void {
    if (seat.isWriting) {
      return;
    }

    const message: LiveMessage = { now, sections: {}, events: seat.events };
    let isEmpty = seat.events.length === 0;

    for (const [section, { version, value }] of this.versions) {
      if (seat.sent.get(section) !== version) {
        seat.sent.set(section, version);
        message.sections[section] = value;
        isEmpty = false;
      }
    }

    if (isEmpty) {
      return;
    }

    seat.events = [];
    seat.isWriting = true;
    void seat.viewer
      .write(JSON.stringify(message))
      // A viewer that went away is taken off its seat by its own connection.
      .catch(() => undefined)
      .finally(() => {
        seat.isWriting = false;
      });
  }

  private noteSection(section: Section, value: unknown): void {
    const text = JSON.stringify(value);
    const kept = this.versions.get(section);

    if (kept?.text !== text) {
      this.versions.set(section, { version: (kept?.version ?? 0) + 1, text, value });
    }
  }

  private noteEvent(event: LiveEvent): void {
    const [history, limit] = event.type === 'chat' ? [this.chat, ChatHistory] : [this.feed, FeedHistory];
    history.push(event);

    if (history.length > limit) {
      history.shift();
    }

    for (const seat of this.seats) {
      seat.events.push(event);
    }
  }

  /** The level and the emblem are the database's: the game's records carry neither. */
  private withProfile(player: LiveSections['players'][number]) {
    const profile = this.profiles.get(player.name);

    return {
      ...player,
      experience: profile?.experience ?? null,
      clan: profile?.clan ?? (player.clan === null ? null : { ...player.clan, hasEmblem: false }),
    };
  }

  private askProfiles(sections: LiveSections, now: number): void {
    const unknown = sections.players
      .map((player) => player.name)
      .filter((name) => !this.profiles.has(name));

    if (unknown.length === 0 || now - this.profilesAskedAt < ProfileRetryMilliseconds) {
      return;
    }

    this.profilesAskedAt = now;
    readCharacterProfiles(unknown)
      .then((profiles) => {
        profiles.forEach((profile, name) => this.profiles.set(name, profile));
        // Everybody who has a row was found, so somebody new need not wait.
        this.profilesAskedAt = profiles.size === unknown.length ? 0 : now;
      })
      .catch((error: unknown) => console.warn('live game: characters were not read', error));
  }
}
