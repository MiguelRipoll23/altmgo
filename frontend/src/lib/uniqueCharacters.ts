/**
 * The unique characters a team can play, by the numbers the game gives them.
 *
 * The game has one of them on each team at most. A room either leaves the choice to
 * the game, which draws a new pair every round, or asks for a character by number.
 */

/** The number the game server takes as "let the game draw one". */
export const AutomaticCharacter = -1;

/** A character a room can ask for. */
export type UniqueCharacter = {
  value: number;
  label: string;
  /** Added by the patcher: every player in the room needs its files. */
  added?: boolean;
};

/**
 * The game's own characters by name, and the added ones by slot: what stands in an
 * added slot is up to the files the players have, so the site does not name it.
 *
 * Metal Gear Mk. II, number one, is missing because it is a role of Sneaking Mission.
 */
export const UniqueCharacters: UniqueCharacter[] = [
  { value: 0, label: 'Old Snake' },
  { value: 2, label: 'Meryl' },
  { value: 3, label: 'Johnny' },
  { value: 4, label: 'Liquid Ocelot' },
  { value: 5, label: 'Mei Ling' },
  { value: 6, label: 'Raiden' },
  { value: 9, label: 'Vamp' },
  { value: 10, label: 'Slot 10', added: true },
  { value: 11, label: 'Slot 11', added: true },
];

/** The two teams, each with the setting that holds its character. */
export const CharacterTeams = [
  { name: 'uniqueCharacterRed', label: 'Red character' },
  { name: 'uniqueCharacterBlue', label: 'Blue character' },
] as const;

/** What a stored character number is called; one that is no character is drawn by the game. */
export function characterName(value: unknown): string {
  return UniqueCharacters.find((character) => character.value === value)?.label ?? 'Automatic';
}
