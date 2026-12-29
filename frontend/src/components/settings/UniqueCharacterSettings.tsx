'use client';

import { allowsUniqueCharacters, type RuleDescription } from '../../lib/dedicatedSettings';
import { AutomaticCharacter, characterName, CharacterTeams, UniqueCharacters } from '../../lib/uniqueCharacters';
import { ChoiceField, SettingRow, SwitchField } from './SettingControls';

/** What the unique characters switch does in the modes the rotation plays. */
function uniqueCharactersHint(rules: RuleDescription[]): string {
  const without = rules.filter((rule) => !allowsUniqueCharacters(rule)).map((rule) => rule.label);
  if (rules.length > 0 && without.length === rules.length) {
    return 'Not available in the modes of this rotation.';
  }

  const hint = 'One player on each team plays a character such as Meryl, Raiden or Vamp.';
  return without.length === 0 ? hint : `${hint} Not in ${without.join(', ')}.`;
}

/** What a team's choice means for the players of the room. */
function characterHint(value: number, playsSneaking: boolean): string {
  const character = UniqueCharacters.find((candidate) => candidate.value === value);
  if (character === undefined) {
    return 'The game draws a character every round.';
  }

  if (character.added) {
    return 'An added character. Every player in the room needs its files.';
  }

  return character.value === 0 && playsSneaking
    ? 'Around a Sneaking Mission round the game draws another character.'
    : 'The team plays this character every round.';
}

/**
 * Whether the room has unique characters, and which one each team plays. The game
 * allows one per team, and never the same one on both.
 */
export function UniqueCharacterSettings({
  rules,
  values,
  defaults,
  onChange,
}: {
  /** The modes the rotation plays. */
  rules: RuleDescription[];
  values: Record<string, unknown>;
  defaults: Record<string, unknown>;
  onChange: (name: string, value: unknown) => void;
}) {
  if (typeof values.uniqueCharacters !== 'boolean') {
    return null;
  }

  const isOffered = rules.length === 0 || rules.some(allowsUniqueCharacters);
  const isOn = values.uniqueCharacters && isOffered;
  const playsSneaking = rules.some((rule) => rule.code === 'SNE');
  const isChanged = typeof defaults.uniqueCharacters === 'boolean' && defaults.uniqueCharacters !== values.uniqueCharacters;

  return (
    <>
      <SettingRow
        label="Unique characters"
        hint={uniqueCharactersHint(rules)}
        changedFrom={isChanged ? (defaults.uniqueCharacters ? 'On' : 'Off') : null}
      >
        <SwitchField
          label="Unique characters"
          checked={isOn}
          disabled={!isOffered}
          onChange={(checked) => onChange('uniqueCharacters', checked)}
        />
      </SettingRow>

      {CharacterTeams.map(({ name, label }) => {
        const value = values[name];
        if (!isOn || typeof value !== 'number') {
          return null;
        }

        const taken = CharacterTeams.filter((team) => team.name !== name).map((team) => values[team.name]);
        return (
          <SettingRow
            key={name}
            label={label}
            hint={characterHint(value, playsSneaking)}
            changedFrom={defaults[name] === value ? null : characterName(defaults[name])}
          >
            <ChoiceField
              label={label}
              value={value}
              options={[
                { value: AutomaticCharacter, label: 'Automatic' },
                ...UniqueCharacters.filter((character) => !taken.includes(character.value)),
              ]}
              onChange={(choice) => onChange(name, choice)}
            />
          </SettingRow>
        );
      })}
    </>
  );
}
