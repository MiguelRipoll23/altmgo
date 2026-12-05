'use client';

import type { RuleDescription } from '../../lib/dedicatedSettings';
import { NumberStepper, SettingRow, SwitchField } from './SettingControls';

/** The range a setting the game server describes is held to. */
export type SettingRange = { minimum: number; maximum: number };

/** The stand-alone settings a mode can own, as the page names them. */
const ModeSettingLabels: Record<string, { label: string; hint?: string; unit?: string }> = {
  deathmatchRounds: { label: 'Rounds' },
  stealthDeathmatchRounds: { label: 'Rounds' },
  sneakingCaptureRounds: { label: 'Rounds' },
  raceRounds: { label: 'Rounds' },
  checkpoints: { label: 'Checkpoints', hint: 'Checkpoints a team has to reach.' },
  sneakingDogTags: { label: 'Dog tags', hint: 'Dog tags Snake has to collect.' },
  snakeDefeats: { label: 'Snake defeats', hint: 'Times Snake has to be defeated for Red and Blue to win.' },
  captureExtraTime: { label: 'Extra time', hint: 'Extend the round until a team wins.' },
  uniqueCharacters: { label: 'Unique characters', hint: 'Assign Snake and Metal Gear Mk. II each round.' },
};

/** The range of a time, in minutes, and of a mode's rounds and tickets in the bank. */
const TimeRange = { minimum: 1, maximum: 30 };
const RoundsRange = { minimum: 1, maximum: 5 };
const TicketsRange = { minimum: 1, maximum: 999 };

/**
 * The settings of each mode the rotation plays, one card per mode: its time,
 * rounds and tickets from the rule timer bank, and any setting that belongs to it
 * alone. A mode that is not in the rotation is not shown, since nothing it sets
 * would be played.
 */
export function ModeSettingsPanel({
  rules,
  bank,
  defaultBank,
  values,
  defaults,
  ranges,
  onBankChange,
  onValueChange,
}: {
  rules: RuleDescription[];
  bank: number[];
  defaultBank: number[] | null;
  values: Record<string, unknown>;
  defaults: Record<string, unknown>;
  ranges: Record<string, SettingRange>;
  onBankChange: (index: number, value: number) => void;
  onValueChange: (name: string, value: unknown) => void;
}) {
  if (rules.length === 0) {
    return <p className="text-base text-muted-foreground">Add a round on the Rotation tab to set its mode.</p>;
  }

  function bankRow(index: number, label: string, range: { minimum: number; maximum: number }, unit?: string, hint?: string) {
    const fallback = defaultBank?.[index];
    return (
      <SettingRow
        key={`bank-${index}-${label}`}
        label={label}
        hint={hint}
        changedFrom={fallback !== undefined && fallback !== bank[index] ? `${fallback}${unit ? ` ${unit}` : ''}` : null}
      >
        <NumberStepper
          label={label.toLowerCase()}
          value={bank[index] ?? range.minimum}
          minimum={range.minimum}
          maximum={range.maximum}
          unit={unit}
          onChange={(value) => onBankChange(index, value)}
        />
      </SettingRow>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {rules.map((rule) => (
        <section key={rule.code} className="mgo-panel px-4 py-2">
          <h3 className="py-2 font-label text-sm uppercase tracking-[0.14em] text-mgo-teal">{rule.label}</h3>

          {rule.bank.time === undefined
            ? // A mode the bank has no time for plays the bank's first time, the
              // Sneaking Mission's, so it is shown here as the same setting.
              bankRow(0, 'Time limit', TimeRange, 'min', 'Shared with Sneaking Mission.')
            : bankRow(rule.bank.time, 'Time limit', TimeRange, 'min')}
          {rule.bank.rounds === undefined ? null : bankRow(rule.bank.rounds, 'Rounds', RoundsRange)}
          {rule.bank.tickets === undefined ? null : bankRow(rule.bank.tickets, 'Tickets', TicketsRange)}

          {rule.settings.map((name) => {
            const { label, hint } = ModeSettingLabels[name] ?? { label: name };
            const value = values[name];
            const fallback = defaults[name];

            if (typeof fallback === 'boolean' || typeof value === 'boolean') {
              return (
                <SettingRow
                  key={name}
                  label={label}
                  hint={hint}
                  changedFrom={fallback !== value && typeof fallback === 'boolean' ? (fallback ? 'On' : 'Off') : null}
                >
                  <SwitchField label={label} checked={value === true} onChange={(checked) => onValueChange(name, checked)} />
                </SettingRow>
              );
            }

            const range = ranges[name] ?? { minimum: 0, maximum: 99 };
            return (
              <SettingRow
                key={name}
                label={label}
                hint={hint}
                changedFrom={fallback !== value && typeof fallback === 'number' ? String(fallback) : null}
              >
                <NumberStepper
                  label={label.toLowerCase()}
                  value={typeof value === 'number' ? value : range.minimum}
                  minimum={range.minimum}
                  maximum={range.maximum}
                  onChange={(next) => onValueChange(name, next)}
                />
              </SettingRow>
            );
          })}
        </section>
      ))}
    </div>
  );
}
