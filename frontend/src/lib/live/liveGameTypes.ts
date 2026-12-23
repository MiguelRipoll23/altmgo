/**
 * The live view's messages, as the backend's `liveGame/liveRoomTypes.ts` writes them.
 */

/** A point of the stage, in tenths of a stage unit. Y is up. */
export type StagePoint = { x: number; y: number; z: number };

/** What the room is doing. */
export type LivePhase = 'waiting' | 'briefing' | 'starting' | 'round' | 'ended';

export type LiveRoom = {
  phase: LivePhase;
  rule: number | null;
  map: number | null;
  /** The place of the current entry in the room's rotation, and how many it holds. */
  rotationIndex: number;
  rotationLength: number;
  maximumPlayers: number;
  /** How long a round of this rule lasts. */
  roundSeconds: number | null;
  /** How many rounds of this rule a stage is played for, `null` for one the room does not say. */
  roundCount: number | null;
  /** Tickets and rounds won of team 0 and team 1. */
  tickets: [number | null, number | null];
  roundsWon: [number, number];
  /** Seconds left of each team's hold in Capture, or `null` in another rule. */
  captureClocks: [number | null, number | null];
  /** What Snake's side has and needs in Sneaking, or `null` in another rule. */
  dogTags: { collected: number; needed: number } | null;
  /** The SOP destabilizer of team 0 and team 1 in Base, or `null` in another rule. */
  destabilizers: [LiveDestabilizer, LiveDestabilizer] | null;
};

/** How far a side is with its SOP destabilizer, and whether the enemy's took its SOP down. */
export type LiveDestabilizer = {
  /** `waiting` is the time a side is kept from one after planting its last. */
  state: 'unearned' | 'available' | 'carried' | 'waiting';
  holder: number | null;
  /** Seconds of holding bases left to earn it, `null` once it is or before the room says. */
  secondsLeft: number | null;
  isSopDown: boolean;
};

/** The clock on screen, and whether it is falling between two updates. */
export type LiveClock = { seconds: number; isRunning: boolean };

export type LivePlayer = {
  slot: number;
  characterId: number;
  name: string;
  clan: { id: number; name: string; hasEmblem: boolean } | null;
  /** What the level is derived from, `null` for a character the site has no row for. */
  experience: number | null;
  isBot: boolean;
  /** 0 blue, 1 red, 2 the third side; `null` while on none. */
  team: number | null;
  isSpectator: boolean;
  /** Which of Sneaking's roles or unique characters the player has, `null` for a soldier. */
  role: number | null;
  isReady: boolean;
  /** 0 to 100, higher is better; `null` before the server has measured it. */
  linkQuality: number | null;
  score: number;
  kills: number;
  deaths: number;
  headshots: number;
  roundsWon: number;
  streak: number;
};

/** How a body is held, whichever animation runs on it. */
export type LivePosture = 'standing' | 'crouching' | 'prone' | 'down';

export type LiveActor = StagePoint & {
  slot: number;
  /** Direction the body faces, 1/65536 of a turn. */
  heading: number;
  posture: LivePosture;
  /** What the character is doing, as a short name such as `Running`. */
  state: string;
  isAlive: boolean;
  /** Both 0 to 100. */
  health: number;
  stamina: number;
  /** The weapon or item in hand, or the last one that was. */
  weapon: number | null;
  /** That weapon is put away and the hands are empty. */
  isHolstered: boolean;
  ammunition: number | null;
  isBoxed: boolean;
  isFiring: boolean;
  condition: 'stunned' | 'asleep' | null;
  /** Just came into play, and cannot be hurt until it attacks or a few seconds pass. */
  isProtected: boolean;
  /** The SOP link the player is in, which its team mates in the same one carry too. */
  sopLink: number | null;
  /** The point looked at. */
  aim: StagePoint | null;
};

export type LiveObjectiveKind = 'target' | 'bomb' | 'goal' | 'base' | 'home';

/** Something of the stage the rule is played over. */
export type LiveObjective = StagePoint & {
  id: string;
  kind: LiveObjectiveKind;
  index: number;
  team: number | null;
  /** The slot carrying it, which is where it is drawn. */
  holder: number | null;
  /** How far a base is taken, -100 (team 0) to 100 (team 1). */
  progress: number | null;
};

/** A thing on the ground: a dropped weapon, an item box or a trap. */
export type LiveItem = StagePoint & { id: string; item: number; owner: number | null; isDevice: boolean };

/** A dog tag that fell from a player in Sneaking, whose side it is drawn in. */
export type LiveDogTag = StagePoint & { index: number; team: number | null; holder: number | null };

/** How a blow lands, which is the icon it is shown with. */
export type LiveBlow =
  | 'bullet'
  | 'headshot'
  | 'blast'
  | 'knife'
  | 'cqc'
  | 'stun'
  | 'tranquilizer'
  | 'sleep'
  | 'unknown';

/** Somebody in a feed line, as they were when it was written. */
export type LivePerson = { slot: number | null; name: string | null; team: number | null };

export type LiveKill = {
  type: 'kill';
  at: number;
  /** `null` when nobody is credited. */
  attacker: LivePerson | null;
  victim: LivePerson;
  weapon: number | null;
  blow: LiveBlow;
  outcome: 'kill' | 'stun' | 'sleep';
};

export type LiveChatLine = {
  type: 'chat';
  at: number;
  speaker: LivePerson;
  /** `radio` is one of the preset phrases, sent with the character's voice. */
  channel: 'all' | 'team' | 'radio';
  text: string;
};

/** Something done with the round's objective, whose text follows the name. */
export type LiveNotice = { type: 'notice'; at: number; person: LivePerson; text: string };

export type LiveEvent = LiveKill | LiveChatLine | LiveNotice;

/** A room as it is being played, kept up to date by the stream. */
export type LiveGame = {
  /** Whether the site is connected to the game server at this moment. */
  isWatching: boolean;
  room: LiveRoom;
  clock: LiveClock | null;
  players: LivePlayer[];
  actors: LiveActor[];
  objectives: LiveObjective[];
  items: LiveItem[];
  dogTags: LiveDogTag[];
};

/** One message of the stream: the parts that changed, and what happened since the last. */
export type LiveMessage = { now: number; sections: Partial<LiveGame>; events: LiveEvent[] };
