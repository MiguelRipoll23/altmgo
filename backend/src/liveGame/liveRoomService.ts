import { LiveActorsService } from './liveActorsService.js';
import { LiveCombatService } from './liveCombatService.js';
import { LiveDestabilizersService } from './liveDestabilizersService.js';
import { LiveDogTagsService } from './liveDogTagsService.js';
import { LiveItemsService } from './liveItemsService.js';
import { LiveObjectivesService, StageRecordKind } from './liveObjectivesService.js';
import { HostSlot, LivePlayersService, SlotCount } from './livePlayersService.js';
import type { LiveEvent, LivePerson, LiveSections } from './liveRoomTypes.js';
import { LiveRoomStateService } from './liveRoomStateService.js';
import { announcement, objectiveEvent, radioPhrase } from './radioPhraseUtils.js';
import { familyOf, isSequenced, streamOf, type GameplayRecord } from './recordCodecUtils.js';
import { readRoomFields } from './roomSettingsUtils.js';
import { readSopLinks } from './sopLinkUtils.js';
import { SpectatorChatOperation, SpectatorResetOperation, SpectatorType } from './spectatorConnectionService.js';

/** Record families, with everything but what they are taken off. */
const Family = {
  linkQuality: 0x0002,
  sopLinks: 0x0261,
  room: 0x1001,
  worldObject: 0x1250,
  operations: 0x1254,
  firstTarget: 0x1256,
  secondTarget: 0x1257,
  hud: 0x1258,
  device: 0x125a,
  firstMainBase: 0x1265,
  secondMainBase: 0x1266,
  firstGauge: 0x1267,
  lastGauge: 0x126b,
  dogTags: 0x12e1,
} as const;

/** The operations of the stream every round shares. */
const Operation = {
  stateBlock: 0x00,
  clock: 0x01,
  stateWrite: 0x02,
  objective: 0x04,
  kill: 0x09,
  countdown: 0x0b,
  ready: 0x1f,
} as const;

/** Places of the round's shared state, as a write names them. */
const FirstHolder = 0x28;
const FirstCaptureClock = 0x2a;
const NoCaptureClock = 0xff;

/** Base, the only rule with SOP destabilizers. */
const BaseRule = 5;

/** Sneaking, whose third side is Snake's and wins with as many tags as every stage asks for. */
const SneakingRule = 4;
const SnakeTeam = 2;
const DogTagsNeeded = 3;

const ClockUnitMilliseconds = 125;
const RadioConfirmed = 2;
/** The channel of a typed line, as the digit the client puts before it. */
const TeamChannel = 0x31;
const RosterKind = 0;
/** Where a briefing's count carries the players who are ready, one bit a slot. */
const ReadySetOffset = 3;
const VacatedBodyBytes = 9;

/**
 * One room, rebuilt from the records a player's client is sent.
 *
 * The connection hands it every record in order and it keeps what they add up to; the
 * parts are read by the hub several times a second and the events as they happen.
 */
export class LiveRoomService {
  private readonly players = new LivePlayersService();
  private readonly combat = new LiveCombatService((fall) => {
    if (this.players.has(fall.victim)) {
      this.publish({
        ...fall,
        type: 'kill',
        attacker: fall.attacker === null ? null : this.personAt(fall.attacker),
        victim: this.personAt(fall.victim),
      });
    }
  });
  private readonly actors = new LiveActorsService(this.combat);
  private readonly objectives = new LiveObjectivesService((slot) => this.actors.positionOf(slot));
  private readonly items = new LiveItemsService();
  private readonly dogTags = new LiveDogTagsService(
    (slot) => this.players.teamOf(slot),
    (slot) => this.actors.positionOf(slot),
  );
  private readonly destabilizers = new LiveDestabilizersService();
  private readonly state = new LiveRoomStateService();

  constructor(private readonly publish: (event: LiveEvent) => void) {}

  clear(): void {
    this.state.clear();
    this.players.clear();
    this.actors.clear();
    this.clearRound();
  }

  /** Everything the room is at this moment. */
  sections(now: number): LiveSections {
    const { room } = this.state;

    return {
      room: {
        ...room,
        dogTags:
          room.rule === SneakingRule ? { collected: this.dogTags.totalOf(SnakeTeam), needed: DogTagsNeeded } : null,
        destabilizers: room.rule === BaseRule ? this.destabilizers.list(now) : null,
      },
      clock: this.state.readClock(now),
      players: this.players.list(),
      actors:
        room.phase === 'briefing' || room.phase === 'waiting'
          ? []
          : this.actors.list(
              (slot) => this.players.has(slot),
              (slot) => this.destabilizers.isLinkDown(slot, this.players.teamOf(slot), now),
              now,
            ),
      objectives: this.objectives.list(),
      items: this.items.list(Family.device),
      dogTags: this.dogTags.list(),
    };
  }

  tick(now: number): void {
    this.combat.tick(now);
  }

  note(record: GameplayRecord, now: number): void {
    const { type, body } = record;

    if (streamOf(type) === streamOf(SpectatorType) && isSequenced(type)) {
      this.noteSpectatorRecord(body, now);
      return;
    }

    const family = familyOf(type);

    if (family === Family.linkQuality) {
      this.players.noteLinkQuality(record.ordinal - 1, body);
    } else if (family === Family.sopLinks) {
      if (record.ordinal === 0) {
        this.actors.setSopLinks(readSopLinks(body));
      }
    } else if (!isSequenced(type)) {
      this.actors.note(record, now);
    } else if (body.length > 0) {
      this.noteRoomRecord(family, body, now);
    }
  }

  private noteRoomRecord(family: number, body: Buffer, now: number): void {
    switch (family) {
      case Family.room:
        this.noteRoster(body, now);
        return;
      case Family.operations:
        this.noteOperation(body, now);
        return;
      case Family.worldObject:
      case Family.device:
        this.items.note(family, body);
        return;
      case Family.firstTarget:
      case Family.secondTarget:
        this.objectives.noteTarget(family - Family.firstTarget, body);
        return;
      case Family.dogTags:
        this.noteDogTag(body, now);
        return;
      case Family.hud:
        this.noteHud(body, now);
        return;
      case Family.firstMainBase:
      case Family.secondMainBase:
        this.noteMainBase(family - Family.firstMainBase, body, now);
        return;
    }

    if (family >= Family.firstGauge && family <= Family.lastGauge && body[0] === 0x03 && body.length >= 2) {
      this.objectives.noteBaseGauge(family - Family.firstGauge, body.readInt8(1));
    }
  }

  private noteRoster(body: Buffer, now: number): void {
    switch (body[0]) {
      case 0x85:
      case 0x86:
        if (body.length === 2 + SlotCount) {
          this.players.noteSlotArray(body[0] === 0x85 ? 'teams' : 'roles', body);
        }
        break;
      case 0x0b:
        if (body[1] === 0) {
          this.state.noteFields(readRoomFields(body), now);
        } else if (body.length > 0x17 && body.readUInt8(1) <= SlotCount) {
          this.players.noteScores(body);
        }
        break;
      case 0x07:
        this.noteStageRecord(body);
        break;
    }
  }

  private noteStageRecord(body: Buffer): void {
    if (body.length < 7) {
      return;
    }

    const kind = body.readUInt8(3);
    const phase = body.readUInt8(6);

    if (phase === 1 && body.length === VacatedBodyBytes && kind === RosterKind) {
      const slot = body.readUInt8(5);
      this.players.remove(slot);
      this.actors.remove(slot);
      return;
    }

    if (phase !== 0) {
      return;
    }

    switch (kind) {
      case RosterKind:
        this.players.noteEntry(body);
        break;
      case StageRecordKind.baseArea:
        this.objectives.noteBaseArea(body);
        break;
      case StageRecordKind.teamArea:
        this.objectives.noteTeamArea(body);
        break;
      case StageRecordKind.customPoint:
        this.objectives.noteCustomPoint(body);
        break;
    }
  }

  private noteOperation(body: Buffer, now: number): void {
    switch (body[0]) {
      case Operation.stateBlock:
        this.clearRound();
        // The block starts at the state's second place, so a place is one byte off here.
        this.noteState(2, body.subarray(1));
        break;
      case Operation.stateWrite:
        if (body.length >= 3) {
          this.noteState(body.readUInt8(1), body.subarray(3, 3 + body.readUInt8(2)));
        }
        break;
      case Operation.clock:
        if (body.length >= 3 && this.state.room.phase !== 'briefing') {
          this.state.setClock((body.readUInt16LE(1) * ClockUnitMilliseconds) / 1_000, now);
        }
        break;
      case Operation.countdown:
        if (body.length >= ReadySetOffset + 4) {
          this.players.setReadySet(body.readUInt32LE(ReadySetOffset));
          this.state.setClock(body.readUInt8(1), now);
        }
        break;
      case Operation.ready:
        if (body.length >= 3) {
          this.players.setReady(body.readUInt8(1), body.readUInt8(2) !== 0);
        }
        break;
      case Operation.kill:
        if (body.length >= 3) {
          this.noteKill(body.readUInt8(1), body.readUInt8(2), now);
        }
        break;
      case Operation.objective: {
        const text = body.length >= 3 ? objectiveEvent(body.readUInt8(1)) : null;

        if (text !== null) {
          this.publish({ type: 'notice', at: now, person: this.personAt(body.readUInt8(2)), text });
        }
        break;
      }
    }
  }

  private noteKill(killer: number, victim: number, now: number): void {
    const isCredited = killer !== HostSlot && killer < SlotCount && killer !== victim;
    this.combat.noteKill(isCredited ? killer : null, victim, now);
    this.destabilizers.noteDeath(victim);
  }

  /** Values of the round's shared state, starting at one of its places. */
  private noteState(first: number, values: Buffer): void {
    for (const [index, value] of values.entries()) {
      const place = first + index;

      if (place === FirstHolder || place === FirstHolder + 1) {
        this.objectives.noteHolderState(place - FirstHolder, value);
      } else if (place === FirstCaptureClock || place === FirstCaptureClock + 1) {
        this.state.setCaptureClock(
          place === FirstCaptureClock ? 0 : 1,
          value === NoCaptureClock ? null : value,
        );
      } else {
        this.destabilizers.noteState(place, value);
      }
    }
  }

  private noteDogTag(body: Buffer, now: number): void {
    const collector = this.dogTags.note(body);

    if (collector !== null) {
      this.publish({ type: 'notice', at: now, person: this.personAt(collector), text: 'has collected a dog tag!' });
    }
  }

  /** The channel of what the game shows the whole room: announcements and the radio. */
  private noteHud(body: Buffer, now: number): void {
    const text = body.length === 2 ? announcement(body.readUInt8(0)) : null;

    if (text === null) {
      this.noteRadio(body, now);
    } else {
      this.publish({ type: 'notice', at: now, person: this.personAt(body.readUInt8(1)), text });
    }
  }

  /** A side's main base was hit, by the player whose destabilizer it was. */
  private noteMainBase(team: number, body: Buffer, now: number): void {
    if (body.length !== 2 || body[0] !== 0) {
      return;
    }

    this.destabilizers.noteAttack(team, now);
    this.publish({
      type: 'notice',
      at: now,
      person: this.personAt(body.readUInt8(1)),
      text: 'has hit the enemy’s main base!',
    });
  }

  private noteRadio(body: Buffer, now: number): void {
    const slot = body[1] ?? 0;
    const macro = body[2] ?? 0;

    if (body.length !== 4 || body[0] !== RadioConfirmed || macro === 0) {
      return;
    }

    this.publish({
      type: 'chat',
      at: now,
      speaker: this.personAt(slot),
      channel: 'radio',
      text: radioPhrase(macro),
    });
  }

  private noteSpectatorRecord(body: Buffer, now: number): void {
    if (body[0] === SpectatorResetOperation) {
      this.clear();
      this.combat.join(now);
      return;
    }

    if (body[0] !== SpectatorChatOperation || body.length <= 6) {
      return;
    }

    const speaker = this.players.findCharacter(body.readUInt32LE(2));

    this.publish({
      type: 'chat',
      at: now,
      speaker: speaker === null ? { slot: null, name: null, team: null } : this.personAt(speaker.slot),
      channel: body[1] === TeamChannel ? 'team' : 'all',
      text: body.toString('utf8', 6),
    });
  }

  private personAt(slot: number): LivePerson {
    return { slot, name: this.players.nameOf(slot), team: this.players.teamOf(slot) };
  }

  private clearRound(): void {
    this.combat.clear();
    this.items.clear();
    this.dogTags.clear();
    this.destabilizers.clear();
  }
}
