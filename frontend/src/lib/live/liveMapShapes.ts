import { HealthColor, NeutralColor, StaminaColor, StaminaParts } from './liveColors';
import { headingRotation } from './liveMotion';
import { drawIcon } from './liveSpriteCache';

/** The client's frame rate, which its map animations are counted in. */
export const FramesPerMillisecond = 60 / 1000;

const PlateEdge = 'rgb(255 154 69 / 0.55)';
const EmptyBar = 'rgb(0 0 0 / 0.6)';

/** What a name plate says: who, in which side's colours, and their vitals out of 100. */
export type Nameplate = { name: string; health: number; stamina: number; color: string; plate: string };

/** The part of the map a character faces, as a short fan in front of its arrow. */
export function paintSight(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  heading: number,
  color: string,
  unit: number,
  isPicked: boolean,
): void {
  const reach = (isPicked ? 90 : 55) * unit;
  const direction = headingRotation(heading) - Math.PI / 2;
  const fan = context.createRadialGradient(x, y, 0, x, y, reach);
  fan.addColorStop(0, color);
  fan.addColorStop(1, 'transparent');
  context.save();
  context.globalAlpha = isPicked ? 0.5 : 0.28;
  context.fillStyle = fan;
  context.beginPath();
  context.moveTo(x, y);
  context.arc(x, y, reach, direction - 0.4, direction + 0.4);
  context.fill();
  context.restore();
}

/** Whoever holds the round's target pulses between its side's two colours. */
export function paintCarried(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  slot: number,
  team: number | null,
  unit: number,
  now: number,
): void {
  const part = (1 - Math.cos(((now * FramesPerMillisecond + slot) / 150) * Math.PI)) / 2;
  const [light, dark] = team === 1 ? ['rgb(255 210 170)', 'rgb(230 60 50)'] : ['rgb(180 255 255)', 'rgb(0 80 200)'];
  drawIcon(context, 'pulse', { x, y, size: 50 * unit, color: dark ?? NeutralColor, alpha: 1 - part });
  drawIcon(context, 'pulse', { x, y, size: 50 * unit, color: light ?? NeutralColor, alpha: part });
}

export function paintAnimal(
  context: CanvasRenderingContext2D,
  animal: 'kerotan' | 'gako',
  x: number,
  y: number,
  unit: number,
): void {
  const [body, face] = animal === 'kerotan' ? ['rgb(20 50 0)', 'rgb(120 200 0)'] : ['rgb(60 30 0)', 'rgb(255 200 0)'];
  drawIcon(context, 'disc', { x, y, size: 34 * unit, color: 'white', alpha: 0.9 });
  drawIcon(context, `${animal}-body`, { x, y, size: 30 * unit, color: body ?? NeutralColor });
  drawIcon(context, `${animal}-face`, { x, y, size: 30 * unit, color: face ?? NeutralColor });
}

/** A dog tag on the ground, in the colour of the side it fell from. */
export function paintDogTag(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  unit: number,
): void {
  const width = 11 * unit;
  const height = 17 * unit;
  context.save();
  context.translate(x, y);
  context.rotate(Math.PI / 7);
  context.beginPath();
  context.roundRect(-width / 2, -height / 2, width, height, width / 2.5);
  context.fillStyle = color;
  context.fill();
  context.lineWidth = 1.5 * unit;
  context.strokeStyle = 'black';
  context.stroke();
  context.beginPath();
  context.arc(0, -height / 2 + 4 * unit, 1.6 * unit, 0, Math.PI * 2);
  context.fillStyle = 'black';
  context.fill();
  context.restore();
}

/** The SOP link between two team mates, as a dashed line under their markers. */
export function paintLink(
  context: CanvasRenderingContext2D,
  from: { x: number; y: number },
  to: { x: number; y: number },
  color: string,
  unit: number,
): void {
  context.save();
  context.globalAlpha = 0.55;
  context.strokeStyle = color;
  context.lineWidth = 1.5 * unit;
  context.setLineDash([5 * unit, 4 * unit]);
  context.beginPath();
  context.moveTo(from.x, from.y);
  context.lineTo(to.x, to.y);
  context.stroke();
  context.restore();
}

export function paintRing(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  part: number,
): void {
  context.save();
  context.strokeStyle = color;
  context.lineWidth = radius / 5;
  context.beginPath();
  context.arc(x, y, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * part);
  context.stroke();
  context.restore();
}

/**
 * The game's name plate: the name over a full bar of health and a dimmer one of stamina
 * in four parts, on a plate in the colour of the player's side.
 *
 * Answers how far down the plate reaches.
 */
export function paintNameplate(
  context: CanvasRenderingContext2D,
  { name, health, stamina, color, plate }: Nameplate,
  x: number,
  top: number,
  unit: number,
): number {
  const size = Math.max(9, 10 * unit);
  const pad = 3 * unit;
  const healthHeight = 4 * unit;
  const staminaHeight = 2.5 * unit;

  context.save();
  context.font = `600 ${size}px ui-sans-serif, system-ui, sans-serif`;
  context.textAlign = 'left';
  context.textBaseline = 'middle';
  const width = Math.max(58 * unit, context.measureText(name).width + pad * 2);
  const inner = width - pad * 2;
  const left = x - width / 2;
  const healthTop = top + size + pad * 1.5;
  const staminaTop = healthTop + healthHeight + unit;
  const bottom = staminaTop + staminaHeight + pad * 0.7;

  context.fillStyle = plate;
  context.fillRect(left, top, width, bottom - top);
  context.strokeStyle = PlateEdge;
  context.lineWidth = 1;
  context.strokeRect(left, top, width, bottom - top);
  context.fillStyle = color;
  context.fillText(name, left + pad, top + pad * 0.8 + size / 2);

  context.fillStyle = EmptyBar;
  context.fillRect(left + pad, healthTop, inner, healthHeight);
  context.fillRect(left + pad, staminaTop, inner, staminaHeight);
  context.fillStyle = HealthColor;
  context.fillRect(left + pad, healthTop, (inner * health) / 100, healthHeight);
  context.fillStyle = StaminaColor;
  context.fillRect(left + pad, staminaTop, (inner * stamina) / 100, staminaHeight);
  context.fillStyle = 'black';

  for (let part = 1; part < StaminaParts; part++) {
    context.fillRect(left + pad + (inner * part) / StaminaParts - unit * 0.75, staminaTop, unit * 1.5, staminaHeight);
  }

  context.restore();

  return bottom;
}

export function paintName(
  context: CanvasRenderingContext2D,
  name: string,
  x: number,
  y: number,
  color: string,
  unit: number,
  alpha: number,
): void {
  context.save();
  context.globalAlpha = alpha;
  paintText(context, name, x, y, color, 12 * unit);
  context.restore();
}

export function paintText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  size: number,
): void {
  context.save();
  context.font = `600 ${Math.max(9, size)}px ui-sans-serif, system-ui, sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.lineWidth = 3;
  context.lineJoin = 'round';
  context.strokeStyle = 'rgb(0 0 0 / 0.85)';
  context.strokeText(text, x, y);
  context.fillStyle = color;
  context.fillText(text, x, y);
  context.restore();
}
