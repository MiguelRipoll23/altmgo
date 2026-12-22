import type { LivePlayer } from './liveRoomTypes.js';
import { isMarked } from './roomSettingsUtils.js';

/** Slots a room has. Slot 0 is the dedicated server itself and is never shown. */
export const SlotCount = 24;
export const HostSlot = 0;

/** Team bytes that are not a side. */
const SpectatorTeam = 0xfe;
const LastTeam = 2;

/** Role bytes of a slot without a character of its own. */
const OrdinaryRole = 0x07;
const EmptyRole = 0x7f;

/**
 * How an entry says it is a bot's: the flag of a player the clients open no session to,
 * and the family of the identifiers the server makes up for bots from their slot.
 */
const BotFlag = 0x20000;
const BotIdentifierFamily = 0x7f;

/** Bytes the two endpoints take in an entry that carries them. */
const EndpointBytes = 12;

/** Marks that a clan name follows the player's. */
const ClanMarker = 3;

/** The score fields this site shows, by their bit in the mask. */
const ScoreField = { team: 1, kills: 5, deaths: 6, score: 8, headshots: 11, roundsWon: 20, streak: 153 } as const;

const ScoreMaskOffset = 2;
const ScoreValuesOffset = 23;
const ScoreFieldCount = 168;

const LinkQualityOffset = 0x15;

type Scores = Pick<LivePlayer, 'kills' | 'deaths' | 'score' | 'headshots' | 'roundsWon' | 'streak'>;

const NoScores: Scores = { kills: 0, deaths: 0, score: 0, headshots: 0, roundsWon: 0, streak: 0 };

type Entry = Pick<LivePlayer, 'characterId' | 'name' | 'clan' | 'isBot'>;

/** Who is in the room: names and clans, sides, roles, scores and connections. */
export class LivePlayersService {
  private readonly entries = new Map<number, Entry>();
  private readonly scores = new Map<number, Scores>();
  private readonly linkQualities = new Map<number, number>();
  private readonly teams = new Map<number, number>();
  private readonly roles = new Map<number, number>();
  private readySet = 0;

  clear(): void {
    this.entries.clear();
    this.scores.clear();
    this.linkQualities.clear();
    this.teams.clear();
    this.roles.clear();
    this.readySet = 0;
  }

  /** Every player in the room, by slot. */
  list(): LivePlayer[] {
    return [...this.entries]
      .filter(([slot]) => slot !== HostSlot)
      .sort(([left], [right]) => left - right)
      .map(([slot, entry]) => {
        const role = this.roles.get(slot) ?? OrdinaryRole;

        return {
          slot,
          ...entry,
          ...(this.scores.get(slot) ?? NoScores),
          team: this.teamOf(slot),
          isSpectator: this.teams.get(slot) === SpectatorTeam,
          role: role === OrdinaryRole || role === EmptyRole ? null : role,
          isReady: entry.isBot || (this.readySet & (1 << slot)) !== 0,
          linkQuality: entry.isBot ? 100 : (this.linkQualities.get(slot) ?? null),
        };
      });
  }

  has(slot: number): boolean {
    return slot !== HostSlot && this.entries.has(slot);
  }

  teamOf(slot: number): number | null {
    const team = this.teams.get(slot);

    return team === undefined || team > LastTeam ? null : team;
  }

  /** The seat and name of a character, for a line that names it by identifier. */
  findCharacter(characterId: number): { slot: number; name: string } | null {
    for (const [slot, entry] of this.entries) {
      if (entry.characterId === characterId) {
        return { slot, name: entry.name };
      }
    }

    return null;
  }

  nameOf(slot: number): string | null {
    return this.entries.get(slot)?.name ?? null;
  }

  remove(slot: number): void {
    this.entries.delete(slot);
    this.scores.delete(slot);
    this.linkQualities.delete(slot);
    this.teams.delete(slot);
    this.roles.delete(slot);
    this.readySet &= ~(1 << slot);
  }

  setReadySet(readySet: number): void {
    this.readySet = readySet;
  }

  setReady(slot: number, isReady: boolean): void {
    this.readySet = isReady ? this.readySet | (1 << slot) : this.readySet & ~(1 << slot);
  }

  noteEntry(body: Buffer): void {
    if (body.length < 0x13) {
      return;
    }

    // An entry without endpoints is twelve bytes shorter in front of its clan and name.
    const shift = body.readUInt8(0x12) === 0 ? 0 : EndpointBytes;
    const nameOffset = 0x38 + shift;

    if (body.length <= nameOffset) {
      return;
    }

    const slot = body.readUInt8(7);
    const nameEnd = body.indexOf(0, nameOffset);
    const name = body.toString('utf8', nameOffset, nameEnd < 0 ? body.length : nameEnd);
    const clanId = body.readUInt32LE(0x13 + shift);
    const hasClan = body.readUInt8(0x37 + shift) === ClanMarker && clanId !== 0 && nameEnd >= 0;
    const clanName = hasClan ? body.toString('utf8', nameEnd + 1).split('\0')[0] : undefined;
    const characterId = body.readUInt32LE(8);

    if (this.entries.get(slot)?.characterId !== characterId) {
      this.scores.delete(slot);
    }

    this.entries.set(slot, {
      characterId,
      name,
      clan: clanName === undefined ? null : { id: clanId, name: clanName },
      isBot: characterId >>> 24 === BotIdentifierFamily || (body.readUInt32LE(0x0c) & BotFlag) !== 0,
    });
  }

  /** The team or role of every slot at once. */
  noteSlotArray(kind: 'teams' | 'roles', body: Buffer): void {
    const target = kind === 'teams' ? this.teams : this.roles;

    for (let slot = 0; slot < SlotCount; slot++) {
      target.set(slot, body.readUInt8(2 + slot));
    }
  }

  noteScores(body: Buffer): void {
    const slot = body.readUInt8(1) - 1;
    const scores = { ...(this.scores.get(slot) ?? NoScores) };
    let offset = ScoreValuesOffset;

    for (let field = 0; field < ScoreFieldCount; field++) {
      if (!isMarked(body, ScoreMaskOffset, field)) {
        continue;
      }

      const width = field === ScoreField.team || (field >= 128 && field <= 152) ? 1 : 2;

      if (offset + width > body.length) {
        break;
      }

      const value = body.readUIntLE(offset, width);
      offset += width;

      switch (field) {
        case ScoreField.team:
          this.teams.set(slot, value);
          break;
        case ScoreField.kills:
          scores.kills = value;
          break;
        case ScoreField.deaths:
          scores.deaths = value;
          break;
        case ScoreField.score:
          scores.score = value;
          break;
        case ScoreField.headshots:
          scores.headshots = value;
          break;
        case ScoreField.roundsWon:
          scores.roundsWon = value;
          break;
        case ScoreField.streak:
          scores.streak = value;
          break;
      }
    }

    this.scores.set(slot, scores);
  }

  /** The score the server gives one player's connection, one value a record. */
  noteLinkQuality(slot: number, body: Buffer): void {
    // Field 150 alone, which is the only one this record is ever written for.
    if (body.length > LinkQualityOffset && isMarked(body, 0, 150)) {
      this.linkQualities.set(slot, body.readUInt8(LinkQualityOffset));
    }
  }
}
