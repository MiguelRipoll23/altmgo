/**
 * The client's own map pictures, tinted the way it tints them.
 *
 * Every one is a white shape on transparency and the game multiplies it by a colour as it
 * draws. A canvas has no such multiply for a sprite, so each picture is filled once per
 * colour and the filled copy is kept.
 */
const images = new Map<string, HTMLImageElement>();
const tinted = new Map<string, HTMLCanvasElement>();

/** The picture at a path, or `null` until it has loaded. */
function loadImage(path: string): HTMLImageElement | null {
  let image = images.get(path);

  if (image === undefined) {
    image = new Image();
    image.src = path;
    images.set(path, image);
  }

  return image.complete && image.naturalWidth > 0 ? image : null;
}

export function tintedImage(path: string, color: string): HTMLCanvasElement | null {
  const key = `${path}|${color}`;
  const kept = tinted.get(key);

  if (kept !== undefined) {
    return kept;
  }

  const image = loadImage(path);

  if (image === null) {
    return null;
  }

  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d');

  if (context === null) {
    return null;
  }

  context.drawImage(image, 0, 0);
  context.globalCompositeOperation = 'source-in';
  context.fillStyle = color;
  context.fillRect(0, 0, canvas.width, canvas.height);
  tinted.set(key, canvas);

  return canvas;
}

export type SpritePlacement = {
  x: number;
  y: number;
  /** Side of the square the picture is fitted in. */
  size: number;
  color: string;
  alpha?: number;
  /** Clockwise, in radians. */
  rotation?: number;
};

/** Draws one of the map's icons, centred on a point. */
export function drawIcon(context: CanvasRenderingContext2D, icon: string, placement: SpritePlacement): void {
  const { x, y, size, color, alpha = 1, rotation = 0 } = placement;
  const sprite = tintedImage(`/live/icons/${icon}.png`, color);

  if (sprite === null) {
    return;
  }

  const scale = size / Math.max(sprite.width, sprite.height);
  context.save();
  context.globalAlpha *= alpha;
  context.translate(x, y);
  context.rotate(rotation);
  context.scale(scale, scale);
  context.drawImage(sprite, -sprite.width / 2, -sprite.height / 2);
  context.restore();
}
