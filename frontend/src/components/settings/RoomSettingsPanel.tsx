'use client';

import { allowsUniqueCharacters, HostStances, type RuleDescription } from '../../lib/dedicatedSettings';
import type { SettingRange } from './ModeSettingsPanel';
import { Input } from '../ui/input';
import { ChoiceField, NumberStepper, SettingRow, SliderField, SwitchField } from './SettingControls';

/** The longest name and description the room list holds. */
const MaximumNameLength = 16;
const MaximumDescriptionLength = 128;

/** The longest room password: the game's password field holds sixteen characters. */
const MaximumPasswordLength = 16;

const BotModes = [
  { value: 'BOTH', label: 'Fill both teams' },
  { value: 'ENEMY', label: 'Fill enemy team' },
];

/** The bots' difficulties by the number the server holds them as; a bot shows its difficulty as its level. */
const BotDifficulties = [
  { value: '1', label: 'Easy', hint: 'Slow to react and inaccurate. The bots show as level 1.' },
  { value: '2', label: 'Medium', hint: 'Bots aim and react like an average player. They show as level 12.' },
  { value: '3', label: 'Hard', hint: 'Quick, accurate, and better at spotting camouflage. The bots show as level 22.' },
  {
    value: '4',
    label: 'Adaptive',
    hint: 'Each bot improves when players kill it and eases off when it kills them. Each one shows its own level, 1 to 22.',
  },
];

/** The room's on/off switches, named as the game's own Create Game screen names them. */
const RoomToggles: { name: string; label: string; hint: string }[] = [
  { name: 'autoAim', label: 'Lock On (auto aim)', hint: 'Players can lock on to a target while aiming.' },
  { name: 'enemyNametags', label: 'Enemy nametag display', hint: 'Show the name tags of enemy players.' },
  { name: 'ghosts', label: 'Ghost pranks', hint: 'Eliminated players may haunt the living.' },
  { name: 'silentMode', label: 'Silent mode', hint: 'Run the room in silent mode.' },
  { name: 'teamsSwitchPositions', label: 'Swap sides between rounds', hint: 'Teams trade spawn sides and objectives after every round of a game.' },
];

/** What the unique characters switch does in the modes the rotation plays. */
function uniqueCharactersHint(rules: RuleDescription[]): string {
  const without = rules.filter((rule) => !allowsUniqueCharacters(rule)).map((rule) => rule.label);
  if (rules.length > 0 && without.length === rules.length) {
    return 'Not available in the modes of this rotation.';
  }

  const hint = 'One player on each team plays a character such as Meryl, Raiden or Vamp.';
  return without.length === 0 ? hint : `${hint} Not in ${without.join(', ')}.`;
}

/**
 * The settings of the room itself rather than of a mode: what it is called, who
 * it admits, how long it briefs, and the rules of conduct every round shares. The level band is only
 * shown while the level limit is on, since it does nothing otherwise.
 */
export function RoomSettingsPanel({
  rules,
  values,
  defaults,
  ranges,
  onChange,
}: {
  /** The modes the rotation plays. */
  rules: RuleDescription[];
  values: Record<string, unknown>;
  defaults: Record<string, unknown>;
  ranges: Record<string, SettingRange>;
  onChange: (name: string, value: unknown) => void;
}) {
  const number = (name: string) => (typeof values[name] === 'number' ? (values[name] as number) : range(name).minimum);
  const range = (name: string) => ranges[name] ?? { minimum: 0, maximum: 99 };
  const changedNumber = (name: string, unit = '') =>
    typeof defaults[name] === 'number' && defaults[name] !== values[name] ? `${defaults[name]}${unit}` : null;
  const changedFlag = (name: string) =>
    typeof defaults[name] === 'boolean' && defaults[name] !== values[name] ? (defaults[name] ? 'On' : 'Off') : null;

  const asText = (value: unknown) => (typeof value === 'string' ? value : '');
  const text = (name: string) => (typeof values[name] === 'string' ? (values[name] as string) : '');
  const changedText = (name: string) =>
    typeof defaults[name] === 'string' && defaults[name] !== values[name] ? (defaults[name] as string) : null;

  const passwordDefault = asText(defaults.roomPassword) === '' ? 'No password' : asText(defaults.roomPassword);
  const botMode = values.botsEnemyTeamOnly === true ? 'ENEMY' : 'BOTH';
  const botDifficulty = (value: unknown) => BotDifficulties.find((option) => option.value === String(value));
  const stance = HostStances.find((option) => option.value === defaults.hostStance)?.label ?? null;

  const offersUniqueCharacters = rules.length === 0 || rules.some(allowsUniqueCharacters);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* General and Bots share the left column; Rules of play stands on its own
          in the right one, so a tall Rules of play leaves no gap under General. */}
      <div className="contents lg:flex lg:flex-col lg:gap-4">
      <section className="mgo-panel px-4 py-2">
        <h3 className="py-2 font-label text-sm uppercase tracking-[0.14em] text-mgo-teal">General</h3>

        <SettingRow label="Name" hint="How the room is listed in the game list." changedFrom={changedText('gameName')}>
          <Input
            aria-label="Room name"
            value={text('gameName')}
            maxLength={MaximumNameLength}
            className="w-full sm:w-64"
            onChange={(event) => onChange('gameName', event.target.value)}
          />
        </SettingRow>

        <SettingRow label="Description" hint="The line shown under the name." changedFrom={changedText('gameComment')}>
          <Input
            aria-label="Room description"
            value={text('gameComment')}
            maxLength={MaximumDescriptionLength}
            className="w-full sm:w-64"
            onChange={(event) => onChange('gameComment', event.target.value)}
          />
        </SettingRow>

        <SettingRow
          label="Password"
          hint="Players are asked for it when they join. Leave empty for an open room."
          changedFrom={defaults.roomPassword !== values.roomPassword ? passwordDefault : null}
        >
          <Input
            aria-label="Room password"
            value={text('roomPassword')}
            maxLength={MaximumPasswordLength}
            autoComplete="off"
            className="w-full sm:w-64"
            onChange={(event) => onChange('roomPassword', event.target.value)}
          />
        </SettingRow>

        <SettingRow label="Maximum players" hint="Seats for players in the room." changedFrom={changedNumber('maxPlayers')}>
          <SliderField
            label="Maximum players"
            value={number('maxPlayers')}
            minimum={range('maxPlayers').minimum}
            maximum={range('maxPlayers').maximum}
            onChange={(value) => onChange('maxPlayers', value)}
          />
        </SettingRow>

        <SettingRow label="Briefing" hint="Wait between two rounds." changedFrom={changedNumber('briefingMinutes', ' min')}>
          <NumberStepper
            label="briefing minutes"
            unit="min"
            value={number('briefingMinutes')}
            minimum={range('briefingMinutes').minimum}
            maximum={range('briefingMinutes').maximum}
            onChange={(value) => onChange('briefingMinutes', value)}
          />
        </SettingRow>

        <SettingRow
          label="Idle kick"
          hint={
            number('idleKickMinutes') === 0
              ? 'Off: idle players are never removed.'
              : 'Minutes a player may sit idle before being removed.'
          }
          changedFrom={changedNumber('idleKickMinutes', ' min')}
        >
          <NumberStepper
            label="idle kick minutes"
            unit="min"
            value={number('idleKickMinutes')}
            minimum={range('idleKickMinutes').minimum}
            maximum={range('idleKickMinutes').maximum}
            onChange={(value) => onChange('idleKickMinutes', value)}
          />
        </SettingRow>

        <SettingRow
          label="Host stance"
          hint="How the room describes itself in the game list."
          changedFrom={defaults.hostStance !== values.hostStance ? stance : null}
        >
          <ChoiceField
            label="Host stance"
            value={number('hostStance')}
            options={HostStances}
            onChange={(value) => onChange('hostStance', value)}
          />
        </SettingRow>
      </section>

      <section className="mgo-panel px-4 py-2">
        <h3 className="py-2 font-label text-sm uppercase tracking-[0.14em] text-mgo-teal">Bots</h3>

        <SettingRow label="Bots" hint="Computer players that hold seats in the room." changedFrom={changedFlag('botsEnabled')}>
          <SwitchField
            label="Bots"
            checked={values.botsEnabled === true}
            onChange={(checked) => {
              onChange('botsEnabled', checked);
              // A room with bots records no stats, as on the reference server.
              if (checked) {
                onChange('recordStats', false);
              }
            }}
          />
        </SettingRow>

        {values.botsEnabled === true ? (
          <>
            <SettingRow
              label="Mode"
              hint={
                botMode === 'ENEMY'
                  ? 'Players versus bots: bots only join the team the players are not on.'
                  : 'Bots play on both teams, beside the players and against them.'
              }
              changedFrom={
                defaults.botsEnemyTeamOnly !== values.botsEnemyTeamOnly
                  ? (BotModes.find((option) => option.value === (defaults.botsEnemyTeamOnly === true ? 'ENEMY' : 'BOTH'))
                      ?.label ?? null)
                  : null
              }
            >
              <ChoiceField
                label="Bot mode"
                value={botMode}
                options={BotModes}
                onChange={(value) => onChange('botsEnemyTeamOnly', value === 'ENEMY')}
              />
            </SettingRow>

            <SettingRow
              label="Count"
              hint={
                number('botCount') > 0
                  ? 'How many bots the room holds. A player who joins a full room takes a bot’s seat.'
                  : botMode === 'ENEMY'
                    ? 'Zero fills the whole enemy team.'
                    : 'Zero fills every seat the players are not in.'
              }
              changedFrom={changedNumber('botCount')}
            >
              <NumberStepper
                label="bot count"
                value={number('botCount')}
                minimum={range('botCount').minimum}
                maximum={range('botCount').maximum}
                onChange={(value) => onChange('botCount', value)}
              />
            </SettingRow>

            {typeof values.botDifficulty === 'number' ? (
              <SettingRow
                label="Difficulty"
                hint={botDifficulty(values.botDifficulty)?.hint}
                changedFrom={
                  defaults.botDifficulty !== values.botDifficulty
                    ? (botDifficulty(defaults.botDifficulty)?.label ?? null)
                    : null
                }
              >
                <ChoiceField
                  label="Bot difficulty"
                  value={String(values.botDifficulty)}
                  options={BotDifficulties}
                  onChange={(value) => onChange('botDifficulty', Number(value))}
                />
              </SettingRow>
            ) : null}
          </>
        ) : null}
      </section>
      </div>

      <div className="contents lg:flex lg:flex-col">
      <section className="mgo-panel px-4 py-2">
        <h3 className="py-2 font-label text-sm uppercase tracking-[0.14em] text-mgo-teal">Rules of play</h3>

        {typeof values.recordStats === 'boolean' ? (
          <SettingRow
            label="Record stats"
            hint={
              values.botsEnabled === true
                ? 'Not available in rooms with bots.'
                : "Rounds count toward players' stats, rankings and experience."
            }
            changedFrom={changedFlag('recordStats')}
          >
            <SwitchField
              label="Record stats"
              checked={values.recordStats === true && values.botsEnabled !== true}
              disabled={values.botsEnabled === true}
              onChange={(checked) => onChange('recordStats', checked)}
            />
          </SettingRow>
        ) : null}

        <SettingRow label="Friendly fire" hint="Teammates can hurt one another." changedFrom={changedFlag('friendlyFire')}>
          <SwitchField
            label="Friendly fire"
            checked={values.friendlyFire === true}
            onChange={(checked) => onChange('friendlyFire', checked)}
          />
        </SettingRow>

        {RoomToggles.map(({ name, label, hint }) =>
          typeof values[name] === 'boolean' ? (
            <SettingRow key={name} label={label} hint={hint} changedFrom={changedFlag(name)}>
              <SwitchField label={label} checked={values[name] === true} onChange={(checked) => onChange(name, checked)} />
            </SettingRow>
          ) : null,
        )}

        {typeof values.uniqueCharacters === 'boolean' ? (
          <SettingRow
            label="Unique characters"
            hint={uniqueCharactersHint(rules)}
            changedFrom={changedFlag('uniqueCharacters')}
          >
            <SwitchField
              label="Unique characters"
              checked={values.uniqueCharacters === true && offersUniqueCharacters}
              disabled={!offersUniqueCharacters}
              onChange={(checked) => onChange('uniqueCharacters', checked)}
            />
          </SettingRow>
        ) : null}

        <SettingRow
          label="Assign teams automatically"
          hint="Off lets players pick Red or Blue when they join."
          changedFrom={changedFlag('autoAssignTeams')}
        >
          <SwitchField
            label="Assign teams automatically"
            checked={values.autoAssignTeams === true}
            onChange={(checked) => onChange('autoAssignTeams', checked)}
          />
        </SettingRow>

        <SettingRow
          label="Team-kill kick"
          hint={number('teamKillKick') === 0 ? 'Off: nobody is kicked for team kills.' : 'Team kills a player may make before being removed.'}
          changedFrom={changedNumber('teamKillKick')}
        >
          <NumberStepper
            label="team kills before a kick"
            value={number('teamKillKick')}
            minimum={range('teamKillKick').minimum}
            maximum={range('teamKillKick').maximum}
            onChange={(value) => onChange('teamKillKick', value)}
          />
        </SettingRow>

        <SettingRow label="Level limit" hint="Admit only players near a level." changedFrom={changedFlag('levelLimitEnabled')}>
          <SwitchField
            label="Level limit"
            checked={values.levelLimitEnabled === true}
            onChange={(checked) => onChange('levelLimitEnabled', checked)}
          />
        </SettingRow>

        {values.levelLimitEnabled === true ? (
          <>
            <SettingRow label="Level" hint="The level the band is centred on." changedFrom={changedNumber('levelLimitBase')}>
              <NumberStepper
                label="level"
                value={number('levelLimitBase')}
                minimum={range('levelLimitBase').minimum}
                maximum={range('levelLimitBase').maximum}
                onChange={(value) => onChange('levelLimitBase', value)}
              />
            </SettingRow>
            <SettingRow
              label="Tolerance"
              hint={`Admits levels ${Math.max(1, number('levelLimitBase') - number('levelLimitTolerance'))} to ${
                number('levelLimitBase') + number('levelLimitTolerance')
              }.`}
              changedFrom={changedNumber('levelLimitTolerance')}
            >
              <NumberStepper
                label="level tolerance"
                value={number('levelLimitTolerance')}
                minimum={range('levelLimitTolerance').minimum}
                maximum={range('levelLimitTolerance').maximum}
                onChange={(value) => onChange('levelLimitTolerance', value)}
              />
            </SettingRow>
          </>
        ) : null}
      </section>
      </div>
    </div>
  );
}
