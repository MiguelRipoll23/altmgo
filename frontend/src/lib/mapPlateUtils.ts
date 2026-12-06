/**
 * The geometry of a map's plate: a tactical-sheet drawing generated from the map's
 * number, so every map has its own drawing and the same map always draws the same.
 *
 * It is vector rather than a photograph so a card can be any size without the
 * picture going soft, and it is a drawing rather than a layout: it is not the
 * map's floor plan, it is a recognisable sheet for each map that the card and the
 * detail page share.
 */

/** The plate is drawn on a 200 × 100 sheet. */
export const PlateWidth = 200;
export const PlateHeight = 100;

/**
 * The footprint every contour family is scaled to.
 *
 * The contours are generated from a seed and their wobble makes some maps come
 * out flatter than others — Midtown Maelstrom was noticeably smaller inside the
 * playlist than its neighbours. Fixing the drawn extent rather than leaving it to
 * the seed keeps every plate the same size on the page while the map's own
 * harmonics and blocks still tell the drawings apart.
 */
const ContourWidth = 160;
const ContourHeight = 86;

/** What one plate is made of, in sheet coordinates. */
export type MapPlateShape = {
  /** Closed contour lines, outermost first. */
  contours: string[];
  /** Blocks standing on the sheet: buildings, containers, cover. */
  blocks: { x: number; y: number; width: number; height: number; rotation: number }[];
  /** Routes across the sheet, as open paths. */
  routes: string[];
  /** Where the crosshair sits. */
  marker: { x: number; y: number };
};

/** A small seeded generator, so a map's drawing is the same on every render. */
function seededRandom(seed: number): () => number {
  let state = (seed * 2654435761) >>> 0 || 1;

  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;

    return state / 4294967296;
  };
}

/** A closed smooth path through points, as Catmull-Rom curves turned into Béziers. */
function closedCurve(points: { x: number; y: number }[]): string {
  const count = points.length;
  const at = (index: number) => points[(index + count) % count]!;
  let path = `M${at(0).x.toFixed(1)} ${at(0).y.toFixed(1)}`;

  for (let index = 0; index < count; index += 1) {
    const previous = at(index - 1);
    const current = at(index);
    const next = at(index + 1);
    const after = at(index + 2);
    const first = { x: current.x + (next.x - previous.x) / 6, y: current.y + (next.y - previous.y) / 6 };
    const second = { x: next.x - (after.x - current.x) / 6, y: next.y - (after.y - current.y) / 6 };

    path += ` C${first.x.toFixed(1)} ${first.y.toFixed(1)} ${second.x.toFixed(1)} ${second.y.toFixed(1)} ${next.x.toFixed(1)} ${next.y.toFixed(1)}`;
  }

  return `${path} Z`;
}

/** The drawing for one map number. */
export function mapPlateShape(map: number): MapPlateShape {
  const random = seededRandom(map + 17);
  const centre = { x: 60 + random() * 80, y: 35 + random() * 30 };

  // One wobble per contour family, so the rings nest rather than cross.
  const harmonics = Array.from({ length: 3 }, () => ({
    frequency: 2 + Math.floor(random() * 3),
    phase: random() * Math.PI * 2,
    weight: 0.08 + random() * 0.14,
  }));

  const rings = Array.from({ length: 6 }, (_, ring) => {
    const radius = 14 + ring * 13;
    return Array.from({ length: 14 }, (_, step) => {
      const angle = (step / 14) * Math.PI * 2;
      const wobble = harmonics.reduce(
        (sum, harmonic) => sum + harmonic.weight * Math.sin(angle * harmonic.frequency + harmonic.phase),
        1,
      );

      return {
        x: centre.x + Math.cos(angle) * radius * 1.7 * wobble,
        y: centre.y + Math.sin(angle) * radius * 0.8 * wobble,
      };
    });
  });

  // Fit the family to the same footprint on every map, centring it on a point
  // kept far enough from the edges that the normalized rings stay inside the
  // sheet. The centre is clamped rather than replaced, so the drawing still sits
  // off-centre in the direction its seed chose.
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const ring of rings) {
    for (const point of ring) {
      minX = Math.min(minX, point.x);
      maxX = Math.max(maxX, point.x);
      minY = Math.min(minY, point.y);
      maxY = Math.max(maxY, point.y);
    }
  }

  const source = { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
  const target = {
    x: Math.min(PlateWidth - ContourWidth / 2, Math.max(ContourWidth / 2, centre.x)),
    y: Math.min(PlateHeight - ContourHeight / 2, Math.max(ContourHeight / 2, centre.y)),
  };
  const scaleX = ContourWidth / (maxX - minX);
  const scaleY = ContourHeight / (maxY - minY);

  const contours = rings
    .map((ring) =>
      closedCurve(
        ring.map((point) => ({
          x: target.x + (point.x - source.x) * scaleX,
          y: target.y + (point.y - source.y) * scaleY,
        })),
      ),
    )
    .reverse();

  const blocks = Array.from({ length: 7 + Math.floor(random() * 6) }, () => {
    const width = 6 + random() * 18;
    const height = 4 + random() * 12;

    return {
      x: 8 + random() * (PlateWidth - 16 - width),
      y: 8 + random() * (PlateHeight - 16 - height),
      width,
      height,
      // Most cover in the game sits on the grid; a few pieces are turned.
      rotation: random() < 0.75 ? 0 : (random() - 0.5) * 50,
    };
  });

  const routes = Array.from({ length: 2 }, () => {
    const start = { x: 0, y: 10 + random() * 80 };
    const end = { x: PlateWidth, y: 10 + random() * 80 };
    const bend = { x: 50 + random() * 100, y: 10 + random() * 80 };

    return `M${start.x} ${start.y.toFixed(1)} Q${bend.x.toFixed(1)} ${bend.y.toFixed(1)} ${end.x} ${end.y.toFixed(1)}`;
  });

  return { contours, blocks, routes, marker: target };
}
