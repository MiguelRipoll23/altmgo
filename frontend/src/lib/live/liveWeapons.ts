/**
 * The names and pictures of the weapons and items a live game mentions, by the client's
 * own weapon number.
 *
 * The numbers are its weapon table's rows. The names are the ones the room settings page
 * uses for the same weapons, and the pictures are the client's own silhouettes.
 */
const WeaponNames: Record<number, string> = {
  1: 'Knife',
  2: 'Mk.2',
  3: 'Operator',
  4: 'Mk.23',
  5: 'PMM',
  6: 'Five-seveN',
  7: 'GSR',
  8: 'Desert Eagle',
  9: 'Desert Eagle (long barrel)',
  10: 'Thor',
  11: 'M1911A1',
  12: 'Race Gun',
  13: 'Solar Gun',
  14: 'PSS',
  15: 'G18C',
  16: 'Type 17',
  17: 'MP7',
  18: 'MP5SD2',
  19: 'M10',
  20: 'P90',
  21: 'Bizon',
  22: 'Patriot',
  23: 'Vz.83',
  24: 'M4 Custom',
  25: 'AK102',
  26: 'G3A3',
  27: 'AN94',
  28: 'FAL',
  29: 'Tanegashima',
  30: 'Mk.17',
  31: 'XM8',
  32: 'LMG',
  33: 'HK21E',
  34: 'PKM',
  35: 'M60E4',
  36: 'Twin Barrel',
  37: 'M870 Custom',
  38: 'Saiga-12',
  39: 'VSS',
  40: 'M82A2',
  41: 'DSR-1',
  42: 'M14EBR',
  43: 'Mosin-Nagant',
  44: 'SVD',
  45: 'Rail Gun',
  46: 'MGL-140',
  47: 'XM25',
  48: 'FIM-92A',
  49: 'Javelin',
  50: 'RPG-7',
  51: 'M72A3',
  52: 'Grenade',
  53: 'WP grenade',
  54: 'Stun grenade',
  55: 'Chaff grenade',
  56: 'Smoke grenade',
  57: 'Smoke grenade (red)',
  58: 'Smoke grenade (green)',
  59: 'Smoke grenade (yellow)',
  60: 'Smoke grenade (purple)',
  61: 'Petrol bomb',
  62: 'Magazine',
  63: 'EMP grenade',
  64: 'Claymore',
  65: 'S.G. mine',
  66: 'C4',
  67: 'S.G. satchel',
  68: 'Base buster',
  69: 'Magazine',
  70: 'Emotion magazine',
  71: 'Kerotan',
  72: 'GA-KO',
  73: 'Shield',
  74: 'Twin Barrel',
  75: 'XM320',
  76: 'GP30',
  96: 'AK102 bayonet',
  97: 'Throwing knife',
  98: 'Throwing machete',
  100: 'XM8 Compact',
  101: 'XM8 Sharpshooter',
  102: 'XM8',
  106: 'Claymore',
  107: 'Kick',
  108: 'Punch',
  109: 'Punch',
  110: 'Stomp',
  111: 'Roll',
  112: 'CQC',
  113: 'Drum can',
  114: 'Mk. II manipulator',
  115: 'Door',
  116: 'Drum can',
  117: 'Fire',
  118: 'Fire',
  122: 'Syringe',
  123: 'Knife',
  124: 'Explosion',
  125: 'Explosion',
  126: 'Explosion',
  139: 'Binoculars',
  140: 'ENVG',
  243: 'Weapon strike',
};

/** Weapons that have a picture of their own in `public/live/weapons`. */
const PicturedWeapons = new Set([
  1, 2, 3, 4, 7, 8, 9, 10, 13, 15, 18, 20, 22, 23,
  24, 25, 26, 29, 30, 31, 35, 37, 38, 39, 40, 41, 42, 43,
  44, 47, 49, 50, 52, 53, 54, 55, 56, 63, 64, 65, 66, 67,
  68, 69, 71, 72, 73, 75, 76, 96, 97, 100, 114, 139, 140,
]);

/** Weapons the client draws with another one's picture. */
const SharedPictures: Record<number, number> = {
  57: 56,
  58: 56,
  59: 56,
  60: 56,
  70: 69,
  101: 31,
  102: 31,
  106: 64,
  123: 1,
};

/** What a weapon is called, or `null` for empty hands. */
export function weaponName(weapon: number | null): string | null {
  return weapon === null || weapon === 0 ? null : (WeaponNames[weapon] ?? `Item ${weapon}`);
}

/** The weapon's silhouette, or `null` when the client has none. */
export function weaponPicture(weapon: number | null): string | null {
  const picture = weapon === null ? 0 : (SharedPictures[weapon] ?? weapon);

  return PicturedWeapons.has(picture) ? `/live/weapons/${picture}.png` : null;
}

/** What somebody hiding in a cardboard box is drawn with. */
export const BoxPicture = '/live/weapons/box.png';
