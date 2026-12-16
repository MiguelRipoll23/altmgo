/**
 * The weapons, attachments and items a dedicated room can lock, exactly as
 * mgo2pc.com lists them: its keys, its names and its five groups (Primary,
 * Secondary and Support as the game's Create screen tabs them, then Custom parts
 * and Items). The game server's `weaponRestrictions` setting is a comma list of
 * the locked keys; an empty one leaves everything open.
 */

/** One entry the room can lock. */
export type RestrictableWeapon = { key: string; label: string };

/** mgo2pc.com's groups, in its order. */
export const WeaponGroups: { label: string; weapons: RestrictableWeapon[] }[] = [
  {
    label: 'Primary',
    weapons: [
      { key: 'knife', label: 'Knife' },
      { key: 'mp5', label: 'MP5SD2' },
      { key: 'p90', label: 'P90' },
      { key: 'patriot', label: 'Patriot' },
      { key: 'vz', label: 'Vz.83' },
      { key: 'm4', label: 'M4 Custom' },
      { key: 'ak', label: 'AK102' },
      { key: 'g3a3', label: 'G3A3' },
      { key: 'mk17', label: 'Mk.17' },
      { key: 'xm8', label: 'XM8' },
      { key: 'm60', label: 'M60E4' },
      { key: 'm870', label: 'M870 Custom' },
      { key: 'saiga', label: 'Saiga-12' },
      { key: 'vss', label: 'VSS' },
      { key: 'dsr', label: 'DSR-1' },
      { key: 'm14', label: 'M14EBR' },
      { key: 'mosin', label: 'Mosin-Nagant' },
      { key: 'svd', label: 'SVD' },
      { key: 'rpg', label: 'RPG-7' },
      { key: 'shield', label: 'Shield' },
    ],
  },
  {
    label: 'Secondary',
    weapons: [
      { key: 'mk2', label: 'Mk.2' },
      { key: 'operator', label: 'Operator' },
      { key: 'mk23', label: 'Mk.23' },
      { key: 'gsr', label: 'GSR' },
      { key: 'de', label: 'Desert Eagle' },
      { key: 'g18', label: 'G18C' },
    ],
  },
  {
    label: 'Support',
    weapons: [
      { key: 'grenade', label: 'Grenade' },
      { key: 'wp', label: 'WP grenade' },
      { key: 'stun', label: 'Stun grenade' },
      { key: 'chaff', label: 'Chaff grenade' },
      { key: 'smoke', label: 'Smoke grenade' },
      { key: 'smoke_r', label: 'Smoke grenade (red)' },
      { key: 'smoke_g', label: 'Smoke grenade (green)' },
      { key: 'smoke_y', label: 'Smoke grenade (yellow)' },
      { key: 'eloc', label: 'E-Locator' },
      { key: 'claymore', label: 'Claymore' },
      { key: 'sgmine', label: 'Sleeping gas mine' },
      { key: 'c4', label: 'C4' },
      { key: 'sgsatchel', label: 'Sleeping gas satchel' },
      { key: 'magazine', label: 'Empty magazine' },
    ],
  },
  {
    label: 'Custom',
    weapons: [
      { key: 'suppressor', label: 'Suppressors' },
      { key: 'gp30', label: 'GP30' },
      { key: 'xm320', label: 'XM320' },
      { key: 'masterkey', label: 'Masterkey' },
      { key: 'scope', label: 'Scopes' },
      { key: 'sight', label: 'Dot sights' },
      { key: 'laser', label: 'Laser sights' },
      { key: 'lighthg', label: 'Flashlight (handgun)' },
      { key: 'lightlg', label: 'Flashlight (rifle)' },
      { key: 'grip', label: 'Foregrip' },
    ],
  },
  {
    label: 'Items',
    weapons: [
      { key: 'envg', label: 'ENVG' },
      { key: 'drum', label: 'Drum can' },
    ],
  },
];

const KnownKeys = WeaponGroups.flatMap((group) => group.weapons.map((weapon) => weapon.key));

/** The locked keys a stored setting names, once each; anything unknown is dropped. */
export function parseWeaponRestrictions(text: unknown): Set<string> {
  const words = typeof text === 'string' ? text.split(',') : [];
  return new Set(words.map((word) => word.trim().toLowerCase()).filter((word) => KnownKeys.includes(word)));
}

/** Writes locked keys back in mgo2pc.com's order, as the game server reads them. */
export function formatWeaponRestrictions(locked: Set<string>): string {
  return KnownKeys.filter((key) => locked.has(key)).join(',');
}
