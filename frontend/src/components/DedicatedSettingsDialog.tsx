'use client';

import { Pencil, RotateCcw, Save } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { apiRequest, describeError } from '../api';
import { readSessionToken } from '../session';
import { formatDate } from './DataDisplay';
import { StatusMessage } from './StatusMessage';
import { Button } from './ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './ui/dialog';
import { Input } from './ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { Textarea } from './ui/textarea';

/** One setting the game server lets the site change. */
export type SettingDescription = {
  name: string;
  kind: 'text' | 'number' | 'flag';
  minimum: number | null;
  maximum: number | null;
};

/** One dedicated server and its settings. */
export type DedicatedServer = {
  characterName: string;
  roomName: string;
  defaults: Record<string, unknown>;
  overrides: Record<string, unknown>;
  revision: number;
  updatedAt: string | null;
};

/** What `/api/gameplay-servers` answers. */
export type DedicatedServerList = {
  settings: SettingDescription[];
  servers: DedicatedServer[];
};

/** The answer to a save. */
type SaveReply = { revision: number; restarting: boolean; playersWaitedFor: number; detail: string };

/** What each setting is called on the page, and a line on what it does. */
const SettingLabels: Record<string, { label: string; hint?: string }> = {
  rotation: {
    label: 'Map rotation',
    hint: 'The rounds the room plays, in the server’s rotation format (rule and map per round).',
  },
  ruleTimers: { label: 'Rule timers', hint: 'Time limit of each rule, in the server’s rule timer format.' },
  maxPlayers: { label: 'Maximum players' },
  briefingMinutes: { label: 'Briefing minutes' },
  hostStance: { label: 'Host stance', hint: '0 to 3, as the client’s game settings number them.' },
  teamKillKick: { label: 'Team kills before a kick', hint: '0 turns the kick off.' },
  levelLimitEnabled: { label: 'Level limit' },
  levelLimitBase: { label: 'Level limit base' },
  levelLimitTolerance: { label: 'Level limit tolerance' },
  deathmatchRounds: { label: 'Deathmatch rounds' },
  deathmatchTickets: { label: 'Deathmatch tickets' },
  stealthDeathmatchRounds: { label: 'Stealth Deathmatch rounds' },
  sneakingCaptureRounds: { label: 'Sneaking Capture rounds' },
  raceRounds: { label: 'Race rounds' },
  sneakingDogTags: { label: 'Sneaking dog tags' },
  snakeDefeats: { label: 'Snake defeats' },
  checkpoints: { label: 'Race checkpoints' },
  minuteLimitMinutes: { label: 'Minute limit' },
  friendlyFire: { label: 'Friendly fire' },
  autoAssignTeams: { label: 'Assign teams automatically' },
  captureExtraTime: { label: 'Capture extra time' },
  uniqueCharacters: { label: 'One character per account' },
};

/**
 * The Edit button of a dedicated game's card, and the dialog it opens on that
 * server's game settings. Any signed-in player may change them.
 *
 * A saved change is applied once every player has left the room, so no game in
 * progress is cut short; the players in it are told by a flash news notice that
 * the update is pending, and nobody else is.
 */
export function DedicatedSettingsDialog({
  server,
  settings,
  onSaved,
}: {
  server: DedicatedServer;
  settings: SettingDescription[];
  onSaved: () => void;
}) {
  const current = { ...server.defaults, ...server.overrides };
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Record<string, unknown>>(current);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<string | null>(null);

  // The form opens on the server's settings as they stand now, not on what was
  // typed the last time it was closed without saving.
  useEffect(() => {
    if (open) {
      setDraft({ ...server.defaults, ...server.overrides });
      setError(null);
      setOutcome(null);
    }
  }, [open, server]);

  const changed = settings.some((setting) => !sameValue(draft[setting.name], current[setting.name]));

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setOutcome(null);

    // Only what differs from the deployment's defaults is an override, so a value
    // set back to its default stops being one.
    const overrides: Record<string, unknown> = {};
    for (const setting of settings) {
      const value = draft[setting.name];
      if (value !== undefined && !sameValue(value, server.defaults[setting.name])) {
        overrides[setting.name] = value;
      }
    }

    try {
      const reply = await apiRequest<SaveReply>(
        `/api/gameplay-servers/${encodeURIComponent(server.characterName)}/settings`,
        { method: 'PUT', body: { overrides }, token: readSessionToken() },
      );
      setOutcome(
        !reply.restarting
          ? `Saved. ${reply.detail}`
          : reply.playersWaitedFor === 0
            ? 'Saved. The room is empty, so the server restarts in a few seconds to apply the settings.'
            : `Saved. The settings are applied once the ${reply.playersWaitedFor} ${
                reply.playersWaitedFor === 1 ? 'player' : 'players'
              } in the room leave.`,
      );
      onSaved();
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant="ghost">
          <Pencil className="size-3.5" aria-hidden="true" />
          Edit settings
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{server.roomName || server.characterName} settings</DialogTitle>
          <DialogDescription>
            A change is applied once every player has left the room; the server then restarts on it. The players
            in the room are told the update is pending.
            {server.updatedAt === null ? null : ` Last changed ${formatDate(server.updatedAt)}.`}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {settings.map((setting) => (
              <SettingField
                key={setting.name}
                setting={setting}
                value={draft[setting.name]}
                defaultValue={server.defaults[setting.name]}
                onChange={(value) => setDraft((values) => ({ ...values, [setting.name]: value }))}
              />
            ))}
          </div>

          {error === null ? null : <StatusMessage kind="error">{error}</StatusMessage>}
          {outcome === null ? null : <StatusMessage kind="success">{outcome}</StatusMessage>}

          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy || !changed}>
              <Save aria-hidden="true" />
              Save
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={() => setDraft({ ...server.defaults })}
              title="Put every setting back to the deployment's value"
            >
              <RotateCcw aria-hidden="true" />
              Use the defaults
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** One setting's control, with its default beside it. */
function SettingField({
  setting,
  value,
  defaultValue,
  onChange,
}: {
  setting: SettingDescription;
  value: unknown;
  defaultValue: unknown;
  onChange: (value: unknown) => void;
}) {
  const { label, hint } = SettingLabels[setting.name] ?? { label: setting.name };
  const identifier = `setting-${setting.name}`;
  const wide = setting.kind === 'text';

  return (
    <div className={wide ? 'flex flex-col gap-1.5 sm:col-span-2' : 'flex flex-col gap-1.5'}>
      <label htmlFor={identifier} className="text-base text-muted-foreground">
        {label}
        {setting.kind === 'number' && setting.minimum !== null && setting.maximum !== null
          ? ` (${setting.minimum}–${setting.maximum})`
          : null}
      </label>

      {setting.kind === 'flag' ? (
        <Select value={value === true ? 'on' : 'off'} onValueChange={(choice) => onChange(choice === 'on')}>
          <SelectTrigger id={identifier} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="on">On</SelectItem>
            <SelectItem value="off">Off</SelectItem>
          </SelectContent>
        </Select>
      ) : setting.kind === 'number' ? (
        <Input
          id={identifier}
          type="number"
          inputMode="numeric"
          min={setting.minimum ?? undefined}
          max={setting.maximum ?? undefined}
          value={typeof value === 'number' ? value : ''}
          onChange={(event) => onChange(event.target.value === '' ? undefined : Number(event.target.value))}
        />
      ) : (
        <Textarea
          id={identifier}
          value={typeof value === 'string' ? value : ''}
          onChange={(event) => onChange(event.target.value)}
          spellCheck={false}
          rows={2}
          className="font-mono"
        />
      )}

      <p className="text-sm text-muted-foreground">
        {hint === undefined ? null : `${hint} `}Default: {describeValue(defaultValue)}
      </p>
    </div>
  );
}

/** A stored value as the page writes it. */
function describeValue(value: unknown): string {
  if (typeof value === 'boolean') {
    return value ? 'On' : 'Off';
  }

  return value === undefined || value === null || value === '' ? 'none' : String(value);
}

/** Whether two stored values are the same setting value. */
function sameValue(left: unknown, right: unknown): boolean {
  return typeof left === 'string' && typeof right === 'string' ? left.trim() === right.trim() : left === right;
}
