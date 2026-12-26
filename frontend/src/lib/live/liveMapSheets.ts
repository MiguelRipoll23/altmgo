/**
 * How the game lays its overhead maps over the stage.
 *
 * Each sheet is the client's own picture of a floor, and the numbers are the ones its
 * stage script hands the map: the stage units the sheet is wide and deep, and where the
 * stage's origin sits on it. A point is placed with the client's projection — X runs to
 * the right of the sheet and Z down it — so a marker lands where the game draws it.
 */

/** A sheet's extent and origin, in stage units, and its floors from the lowest up. */
export type MapSheet = {
  width: number;
  depth: number;
  offsetX: number;
  offsetZ: number;
  floors: string[];
};

const Sheets: Record<number, MapSheet> = {
  1: { width: 105000, depth: 105000, offsetX: 1500, offsetZ: -4750, floors: ['1F'] },
  2: { width: 112000, depth: 111300, offsetX: 2000, offsetZ: 98500, floors: ['1F'] },
  3: { width: 90097, depth: 92543, offsetX: -1125, offsetZ: -12937, floors: ['1F', '2F'] },
  4: { width: 138000, depth: 137160, offsetX: -17500, offsetZ: 64000, floors: ['1F', '2F', '3F'] },
  5: { width: 105000, depth: 106650, offsetX: 5500, offsetZ: 5200, floors: ['B1F', '1F', '2F'] },
  6: { width: 89870, depth: 83700, offsetX: 1250, offsetZ: -4000, floors: ['B1F', '1F', '2F'] },
  7: { width: 70448, depth: 70448, offsetX: -150, offsetZ: -1300, floors: ['B1F', '1F'] },
  8: { width: 107635, depth: 108000, offsetX: 2500, offsetZ: -1500, floors: ['1F'] },
  9: { width: 100000, depth: 103500, offsetX: 0, offsetZ: 35500, floors: ['B1F', '1F', '2F'] },
  10: { width: 85050, depth: 84000, offsetX: -23600, offsetZ: 3200, floors: ['1F', '2F', '3F'] },
  11: { width: 173589, depth: 171505, offsetX: -39250, offsetZ: -83325, floors: ['1F', '2F'] },
  12: { width: 240941, depth: 120471, offsetX: 7000, offsetZ: 88500, floors: ['1F'] },
  13: { width: 139320, depth: 135000, offsetX: -10000, offsetZ: 8700, floors: ['1F', '2F', '3F'] },
  14: { width: 175050, depth: 173751, offsetX: 2875, offsetZ: -39875, floors: ['1F'] },
  15: { width: 119028, depth: 121752, offsetX: 5750, offsetZ: 8750, floors: ['B1F', '1F', '2F'] },
  17: { width: 125972, depth: 122285, offsetX: -104775, offsetZ: -99705, floors: ['1F'] },
  18: { width: 136379, depth: 137739, offsetX: 1, offsetZ: -8288, floors: ['1F'] },
  19: { width: 105370, depth: 106392, offsetX: 101852, offsetZ: 205296, floors: ['B1F', '1F', '2F'] },
  20: { width: 108276, depth: 109736, offsetX: 45718, offsetZ: -59069, floors: ['1F'] },
  21: { width: 125573, depth: 125573, offsetX: 70314, offsetZ: 250112, floors: [] },
  22: { width: 183059, depth: 203855, offsetX: -4078, offsetZ: 110399, floors: ['1F'] },
  23: { width: 90452, depth: 90452, offsetX: -48020, offsetZ: 31160, floors: ['1F'] },
  24: { width: 160083, depth: 160083, offsetX: 4090, offsetZ: -1480, floors: ['1F', '2F'] },
};

/** Positions are sent in tenths of a stage unit. */
const StageUnitsPerTenth = 10;

/** Drawn for a map this build has no sheet of, so its players still have somewhere to be. */
const UnknownSheet: MapSheet = { width: 140_000, depth: 140_000, offsetX: 0, offsetZ: 0, floors: [] };

export function mapSheet(map: number | null): MapSheet {
  return (map === null ? undefined : Sheets[map]) ?? UnknownSheet;
}

/** The floor shown first: the ground floor, which every sheet with floors has. */
export function groundFloor(sheet: MapSheet): string | null {
  return sheet.floors.find((floor) => floor === '1F') ?? sheet.floors[0] ?? null;
}

/** Where a point falls on its sheet, 0 to 1 across and down. */
export function projectPoint(sheet: MapSheet, x: number, z: number): { u: number; v: number } {
  return {
    u: 0.5 + (x * StageUnitsPerTenth + sheet.offsetX) / sheet.width,
    v: 0.5 + (z * StageUnitsPerTenth + sheet.offsetZ) / sheet.depth,
  };
}

export function floorImage(map: number, floor: string): string {
  return `/live/maps/${map}-${floor.toLowerCase()}.png`;
}

export function gridImage(map: number): string {
  return `/live/maps/${map}-grid.png`;
}
