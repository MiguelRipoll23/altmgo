'use client';

import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import {
  Maps,
  MaximumRounds,
  MinimumRounds,
  Rules,
  findRule,
  roundOptionsFor,
  withOfferedOption,
  type RotationRound,
} from '../../lib/dedicatedSettings';
import { Button } from '../ui/button';
import { ChoiceField } from './SettingControls';

/**
 * The rounds a room plays, one row each: the mode, the map and the round's option.
 *
 * A game is at least two rounds, so the last two rows cannot be removed, and the
 * room's reply carries sixteen, so no row can be added past that. A round's time,
 * rounds and tickets belong to its mode and are set on the Modes tab.
 */
export function RotationEditor({
  rounds,
  onChange,
}: {
  rounds: RotationRound[];
  onChange: (rounds: RotationRound[]) => void;
}) {
  function update(index: number, change: Partial<RotationRound>) {
    onChange(rounds.map((round, position) => (position === index ? { ...round, ...change } : round)));
  }

  function move(index: number, offset: number) {
    const next = [...rounds];
    const [round] = next.splice(index, 1);
    if (round !== undefined) {
      next.splice(index + offset, 0, round);
    }
    onChange(next);
  }

  function add() {
    // A new round repeats the last one, which is the round a player most often
    // wants again, and is always a mode and map the server already accepts.
    const last: RotationRound = rounds[rounds.length - 1] ?? { rule: 'TDM', map: Maps[0] ?? '', option: 'NORMAL' };
    onChange([...rounds, withOfferedOption({ ...last })]);
  }

  return (
    <div className="space-y-3">
      <ol className="space-y-2">
        {rounds.map((round, index) => {
          // A mode the add list does not offer (Interval) stays choosable on the
          // round that already plays it, so loading a rotation never rewrites it.
          const ruleOptions = Rules.filter((rule) => rule.offered || rule.code === round.rule).map((rule) => ({
            value: rule.code,
            label: rule.label,
          }));
          const mapOptions = (Maps.includes(round.map) ? Maps : [round.map, ...Maps]).map((map) => ({
            value: map,
            label: map,
          }));

          return (
            <li
              key={index}
              className="grid grid-cols-[2rem_1fr] items-center gap-2 rounded-lg border border-border/70 bg-white/[0.03] p-2 sm:grid-cols-[2rem_minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,0.9fr)_auto]"
            >
              <span className="text-center font-display text-lg font-bold tabular-nums text-mgo-orange">
                {index + 1}
              </span>
              <ChoiceField
                label={`Round ${index + 1} mode`}
                value={findRule(round.rule)?.code ?? round.rule}
                options={ruleOptions}
                className="sm:w-full"
                onChange={(rule) => update(index, withOfferedOption({ ...round, rule }))}
              />
              <span className="sm:hidden" />
              <ChoiceField
                label={`Round ${index + 1} map`}
                value={round.map}
                options={mapOptions}
                className="sm:w-full"
                onChange={(map) => update(index, { map })}
              />
              <span className="sm:hidden" />
              <ChoiceField
                label={`Round ${index + 1} option`}
                value={round.option}
                options={roundOptionsFor(round)}
                className="sm:w-full"
                onChange={(option) => update(index, { option })}
              />
              <span className="sm:hidden" />
              <div className="flex justify-end gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Move round ${index + 1} up`}
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                >
                  <ArrowUp aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Move round ${index + 1} down`}
                  disabled={index === rounds.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDown aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Remove round ${index + 1}`}
                  disabled={rounds.length <= MinimumRounds}
                  title={rounds.length <= MinimumRounds ? `A game is at least ${MinimumRounds} rounds` : undefined}
                  onClick={() => onChange(rounds.filter((_, position) => position !== index))}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" disabled={rounds.length >= MaximumRounds} onClick={add}>
          <Plus aria-hidden="true" />
          Add round
        </Button>
        <p className="text-sm text-muted-foreground">
          {rounds.length} of {MinimumRounds}–{MaximumRounds} rounds. The room plays them in order and starts again
          at the top.
        </p>
      </div>
    </div>
  );
}
