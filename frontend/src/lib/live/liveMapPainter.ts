import { MapColor, NeutralColor, plateColor, playerColor, teamColor } from './liveColors';
import type { LiveActor, LiveGame, LiveItem, LiveObjective } from './liveGameTypes';
import { floorImage, gridImage, mapSheet, type MapSheet } from './liveMapSheets';
import {
  FramesPerMillisecond,
  paintAnimal,
  paintCarried,
  paintDogTag,
  paintLink,
  paintName,
  paintNameplate,
  paintRing,
  paintSight,
  paintText,
} from './liveMapShapes';
import { mapView, placeOf, type MapCamera, type MapView } from './liveMapView';
import { headingRotation, type LiveMotion } from './liveMotion';
import { drawIcon, tintedImage } from './liveSpriteCache';

/** Icon sizes are the client's, on its 720-line screen. */
const ScreenLines = 720;

/** Side of each icon there, in pixels. */
const IconSize = { arrow: 28, arrowShadow: 30, base: 32, baseShadow: 38, satellites: 56, point: 32, target: 28 };
const ShadowAlpha = 60 / 128;

/** The floors that are not being looked at are drawn at half strength. */
const OtherFloorAlpha = 0.5;

/** Somebody this far above or below the player followed is drawn larger or smaller. */
const FloorTenths = 200;

/** The ring a shot spreads: its size and strength at each of the client's frames. */
const FiringFrames = [
  { at: 0, scale: 0.25, alpha: 0.84 },
  { at: 79, scale: 0.65, alpha: 0.84 },
  { at: 110, scale: 0.8, alpha: 0.69 },
  { at: 150, scale: 1, alpha: 0 },
];

/** Items of the client's table that lie on the map as an animal's face. */
const Kerotan = 71;
const Gako = 72;

/** Somebody who has just come into play is transparent in the game until they can be hurt. */
const ProtectedAlpha = 0.4;

const CaptureRule = 3;
const RescueRule = 2;

export type MapScene = {
  game: LiveGame;
  camera: MapCamera;
  floor: string | null;
  followed: number | null;
  hovered: number | null;
  now: number;
};

/** Draws a live room the way the game draws its overhead map. */
export class LiveMapPainter {
  private readonly shotAt = new Map<number, number>();

  constructor(private readonly motion: LiveMotion) {}

  paint(context: CanvasRenderingContext2D, width: number, height: number, scene: MapScene): void {
    const { game, camera, now } = scene;
    const sheet = mapSheet(game.room.map);
    const view = mapView(sheet, camera, width, height);
    const unit = Math.max(0.7, Math.min(width, height) / ScreenLines);
    this.motion.follow(game.actors, now);
    context.clearRect(0, 0, width, height);
    this.paintSheet(context, sheet, view, scene);

    for (const item of game.items) {
      this.paintItem(context, item, placeOf(sheet, view, item.x, item.z), unit);
    }

    for (const objective of game.objectives.filter(({ holder }) => holder === null)) {
      this.paintObjective(context, objective, game, placeOf(sheet, view, objective.x, objective.z), unit);
    }

    for (const { team, x, z } of game.dogTags) {
      const place = placeOf(sheet, view, x, z);
      paintDogTag(context, place.x, place.y, teamColor(team), unit);
    }

    this.paintLinks(context, sheet, view, unit, scene);

    // The dead lie under the living, and the player followed is over everybody.
    const order = [...game.actors].sort(
      (left, right) => rank(left, scene) - rank(right, scene) || left.slot - right.slot,
    );

    for (const actor of order) {
      this.paintActor(context, actor, sheet, view, unit, scene);
    }
  }

  /** Joins the players of each SOP link one to the next. */
  private paintLinks(
    context: CanvasRenderingContext2D,
    sheet: MapSheet,
    view: MapView,
    unit: number,
    { game, now }: MapScene,
  ): void {
    const last = new Map<number, { x: number; y: number }>();

    for (const { slot, sopLink } of game.actors) {
      const pose = this.motion.poseOf(slot, now);

      if (sopLink === null || pose === null) {
        continue;
      }

      const place = placeOf(sheet, view, pose.x, pose.z);
      const from = last.get(sopLink);
      const team = game.players.find((player) => player.slot === slot)?.team ?? null;
      last.set(sopLink, place);

      if (from !== undefined) {
        paintLink(context, from, place, teamColor(team), unit);
      }
    }
  }

  private paintSheet(
    context: CanvasRenderingContext2D,
    sheet: MapSheet,
    view: MapView,
    { game, floor }: MapScene,
  ): void {
    const { map } = game.room;

    if (map === null) {
      return;
    }

    context.save();
    // The client adds the lines of the map to what is behind them.
    context.globalCompositeOperation = 'lighter';
    const grid = tintedImage(gridImage(map), MapColor);

    if (grid !== null) {
      context.globalAlpha = 0.8;
      context.drawImage(grid, view.left, view.top, view.width, view.height);
    }

    for (const name of sheet.floors) {
      const image = tintedImage(floorImage(map, name), MapColor);

      if (image !== null) {
        context.globalAlpha = name === floor ? 1 : OtherFloorAlpha;
        context.drawImage(image, view.left, view.top, view.width, view.height);
      }
    }

    context.restore();
  }

  private paintItem(
    context: CanvasRenderingContext2D,
    { item, isDevice }: LiveItem,
    { x, y }: { x: number; y: number },
    unit: number,
  ): void {
    if (item === Kerotan || item === Gako) {
      paintAnimal(context, item === Kerotan ? 'kerotan' : 'gako', x, y, unit);
      return;
    }

    const icon = isDevice ? 'device' : 'item';
    drawIcon(context, `${icon}-outline`, { x, y, size: 22 * unit, color: 'black' });
    drawIcon(context, icon, { x, y, size: 20 * unit, color: NeutralColor, alpha: 0.85 });
  }

  private paintObjective(
    context: CanvasRenderingContext2D,
    { kind, index, team, progress }: LiveObjective,
    game: LiveGame,
    { x, y }: { x: number; y: number },
    unit: number,
  ): void {
    const color = teamColor(team);

    if (kind === 'home') {
      drawIcon(context, 'base', { x, y, size: IconSize.baseShadow * unit, color: 'black', alpha: 110 / 128 });
      drawIcon(context, 'base', { x, y, size: IconSize.base * unit, color });
      drawIcon(context, 'base-satellites', { x, y, size: IconSize.satellites * unit, color });
      return;
    }

    if (kind === 'target') {
      const animal = targetAnimal(game.room.rule, index);

      if (animal !== null) {
        paintAnimal(context, animal, x, y, unit);
        return;
      }
    }

    if (kind === 'base' || kind === 'goal') {
      const radius = (IconSize.point / 2) * unit;
      drawIcon(context, 'disc', { x, y, size: 46 * unit, color: 'black', alpha: ShadowAlpha });
      paintRing(context, x, y, radius, NeutralColor, 1);

      if (progress !== null && progress !== 0) {
        paintRing(context, x, y, radius, teamColor(progress < 0 ? 0 : 1), Math.abs(progress) / 100);
      }

      paintText(context, String.fromCharCode(65 + index), x, y, color, 17 * unit);
      return;
    }

    drawIcon(context, 'disc', { x, y, size: 30 * unit, color: 'black', alpha: ShadowAlpha });
    drawIcon(context, 'target', { x, y, size: IconSize.target * unit, color: MapColor });
  }

  private paintActor(
    context: CanvasRenderingContext2D,
    actor: LiveActor,
    sheet: MapSheet,
    view: MapView,
    unit: number,
    { game, followed, hovered, now }: MapScene,
  ): void {
    const player = game.players.find(({ slot }) => slot === actor.slot);
    const pose = this.motion.poseOf(actor.slot, now);

    if (player === undefined || pose === null) {
      return;
    }

    const { x, y } = placeOf(sheet, view, pose.x, pose.z);
    const color = playerColor(player, game.room.rule);
    const isPicked = actor.slot === followed || actor.slot === hovered;
    const size = unit * this.heightScale(actor, game, followed);

    if (!actor.isAlive) {
      drawIcon(context, 'skull', { x, y, size: 24 * size, color, alpha: 0.75 });
      paintName(context, player.name, x, y + 24 * unit, color, unit, 0.6);
      return;
    }

    paintSight(context, x, y, pose.heading, color, unit, isPicked);

    if (actor.isFiring) {
      this.paintShot(context, actor, sheet, view, { x, y }, unit, now);
    } else {
      this.shotAt.delete(actor.slot);
    }

    const rotation = headingRotation(pose.heading);
    context.save();
    context.globalAlpha = actor.isProtected ? ProtectedAlpha : 1;
    drawIcon(context, 'arrow-fill', {
      x,
      y,
      size: IconSize.arrowShadow * size,
      color: 'black',
      alpha: ShadowAlpha,
      rotation,
    });
    drawIcon(context, actor.slot === followed ? 'arrow-self' : 'arrow', {
      x,
      y,
      size: IconSize.arrow * size,
      color,
      rotation,
    });
    context.restore();

    const carried = game.objectives.find(({ holder }) => holder === actor.slot);

    if (carried !== undefined) {
      paintCarried(context, x, y, actor.slot, player.team, unit, now);
      const animal = targetAnimal(game.room.rule, carried.index);

      if (carried.kind === 'target' && animal !== null) {
        paintAnimal(context, animal, x + 20 * unit, y - 16 * unit, unit * 0.8);
      }
    }

    if (actor.condition !== null) {
      drawIcon(context, 'stun', { x, y: y - 20 * unit, size: 24 * unit, color: MapColor });
    }

    const { health, stamina } = actor;
    const plate = plateColor(player, game.room.rule);
    const bottom = paintNameplate(context, { name: player.name, health, stamina, color, plate }, x, y + 17 * unit, unit);

    if (isPicked) {
      paintText(context, actor.state, x, bottom + 9 * unit, 'white', 11 * unit);
    }
  }

  /** The client draws somebody on a higher floor larger, and on a lower one smaller. */
  private heightScale(actor: LiveActor, game: LiveGame, followed: number | null): number {
    const reference = game.actors.find(({ slot }) => slot === followed);

    if (reference === undefined || Math.abs(actor.y - reference.y) < FloorTenths) {
      return 1;
    }

    return actor.y > reference.y ? 1.25 : 0.8;
  }

  private paintShot(
    context: CanvasRenderingContext2D,
    actor: LiveActor,
    sheet: MapSheet,
    view: MapView,
    { x, y }: { x: number; y: number },
    unit: number,
    now: number,
  ): void {
    const startedAt = this.shotAt.get(actor.slot) ?? now;
    const frame = (now - startedAt) * FramesPerMillisecond;
    const last = FiringFrames[FiringFrames.length - 1]?.at ?? 0;
    this.shotAt.set(actor.slot, frame > last ? now : startedAt);
    const { scale, alpha } = firingAt(Math.min(frame, last));
    drawIcon(context, 'firing', { x, y, size: 70 * unit * scale, color: 'white', alpha });

    if (actor.aim !== null) {
      const aim = placeOf(sheet, view, actor.aim.x, actor.aim.z);
      context.save();
      context.strokeStyle = 'rgb(255 255 255 / 0.45)';
      context.lineWidth = unit;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(aim.x, aim.y);
      context.stroke();
      context.restore();
      drawIcon(context, 'aim', { x: aim.x, y: aim.y, size: 16 * unit, color: 'white', alpha: 0.7 });
    }
  }
}

/** Which of the animals a carried target is, in the rules that carry one. */
function targetAnimal(rule: number | null, index: number): 'kerotan' | 'gako' | null {
  if (rule === RescueRule) {
    return 'gako';
  }

  return rule === CaptureRule ? (index === 0 ? 'kerotan' : 'gako') : null;
}

function rank(actor: LiveActor, { followed, hovered }: MapScene): number {
  return actor.slot === followed ? 3 : actor.slot === hovered ? 2 : actor.isAlive ? 1 : 0;
}

function firingAt(frame: number): { scale: number; alpha: number } {
  const next = FiringFrames.findIndex(({ at }) => at > frame);
  const from = FiringFrames[next === -1 ? FiringFrames.length - 1 : next - 1];
  const to = FiringFrames[next === -1 ? FiringFrames.length - 1 : next];

  if (from === undefined || to === undefined || from === to) {
    return { scale: to?.scale ?? 1, alpha: to?.alpha ?? 0 };
  }

  const part = (frame - from.at) / (to.at - from.at);

  return { scale: from.scale + (to.scale - from.scale) * part, alpha: from.alpha + (to.alpha - from.alpha) * part };
}
