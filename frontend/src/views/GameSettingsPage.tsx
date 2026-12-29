'use client';

import { ArrowLeft, RotateCcw, Save, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { apiRequest, describeError } from '../api';
import { LoadingBlock, formatDate } from '../components/DataDisplay';
import { StatusMessage } from '../components/StatusMessage';
import { ModeSettingsPanel, type SettingRange } from '../components/settings/ModeSettingsPanel';
import { RoomSettingsPanel } from '../components/settings/RoomSettingsPanel';
import { RotationEditor } from '../components/settings/RotationEditor';
import { WeaponRestrictionsPanel } from '../components/settings/WeaponRestrictionsPanel';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { useApiResource } from '../components/useApiResource';
import {
  formatRotation,
  formatTimerBank,
  parseRotation,
  withOfferedOption,
  parseTimerBank,
  rotationProblem,
  rulesInRotation,
  TimerBankLength,
  type RotationRound,
} from '../lib/dedicatedSettings';
import { formatWeaponRestrictions, parseWeaponRestrictions } from '../lib/weaponRestrictions';

/** One setting the game server lets the site change. */
type SettingDescription = { name: string; kind: 'text' | 'number' | 'flag'; minimum: number | null; maximum: number | null };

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
export type DedicatedServerList = { settings: SettingDescription[]; servers: DedicatedServer[] };

/** The answer to a save. */
type SaveReply = { revision: number; restarting: boolean; playersWaitedFor: number; detail: string };

/** The parts of a game the page needs: which server hosts it, and where to go back to. */
type GameHost = { id: number; name: string; hostName: string | null; dedicated: boolean };

/** The edit state of a server: its plain values, the rotation's rows and the timer bank. */
type Draft = { values: Record<string, unknown>; rounds: RotationRound[]; bank: number[] };

/** The bank a server states, or the deployment's when its own is unreadable. */
function bankOf(values: Record<string, unknown>, defaults: Record<string, unknown>): number[] {
  return (
    parseTimerBank(String(values.ruleTimers ?? '')) ??
    parseTimerBank(String(defaults.ruleTimers ?? '')) ??
    Array.from({ length: TimerBankLength }, () => 5)
  );
}

/**
 * The draft a server's stored settings open as. A stored round whose option its rule
 * does not offer opens without it, as a change to save: the game server refuses it.
 */
function draftOf(server: DedicatedServer): Draft {
  const values = { ...server.defaults, ...server.overrides };
  const rounds = parseRotation(String(values.rotation ?? '')).map(withOfferedOption);
  return { values, rounds, bank: bankOf(values, server.defaults) };
}

/** The draft written back as the settings the game server stores. */
function settingsOf(draft: Draft): Record<string, unknown> {
  return { ...draft.values, rotation: formatRotation(draft.rounds), ruleTimers: formatTimerBank(draft.bank) };
}

/** Whether two values are the same setting, the two text settings compared as the server reads them. */
function sameSetting(name: string, left: unknown, right: unknown): boolean {
  if (name === 'rotation' && typeof left === 'string' && typeof right === 'string') {
    return formatRotation(parseRotation(left)) === formatRotation(parseRotation(right));
  }

  if (name === 'ruleTimers' && typeof left === 'string' && typeof right === 'string') {
    return (parseTimerBank(left) ?? []).join(',') === (parseTimerBank(right) ?? []).join(',');
  }

  if (name === 'weaponRestrictions') {
    return formatWeaponRestrictions(parseWeaponRestrictions(left)) === formatWeaponRestrictions(parseWeaponRestrictions(right));
  }

  return left === right;
}

/**
 * The edit page of a dedicated game's settings, reached from the game's page.
 *
 * The settings are split the way a player thinks about a room: the room itself,
 * the rounds it plays, and what each of its modes is played to. Only the
 * settings of the modes the rotation plays are shown, so a field never sets
 * something no round uses. Any signed-in player may save; the server applies the
 * change once every player has left the room.
 */
export function GameSettingsPage({ identifier }: { identifier: string }) {
  const game = useApiResource<{ game: GameHost }>(`/api/games/${encodeURIComponent(identifier)}`);
  const list = useApiResource<DedicatedServerList>('/api/gameplay-servers');

  const host = game.data?.game ?? null;
  const server = useMemo(
    () => list.data?.servers.find((candidate) => host?.dedicated && candidate.characterName === host.hostName) ?? null,
    [list.data, host],
  );

  const ranges = useMemo(() => {
    const byName: Record<string, SettingRange> = {};
    for (const setting of list.data?.settings ?? []) {
      if (setting.minimum !== null && setting.maximum !== null) {
        byName[setting.name] = { minimum: setting.minimum, maximum: setting.maximum };
      }
    }
    return byName;
  }, [list.data]);

  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<string | null>(null);

  // The draft opens on the stored settings, and again after a save reads them back.
  useEffect(() => {
    if (server !== null) {
      setDraft(draftOf(server));
    }
  }, [server]);

  // Only the first read hides the page: the one after a save keeps it as it is, on the
  // tab and at the height the reader saved from.
  if (game.loading || (list.loading && list.data === null)) {
    return <LoadingBlock centered />;
  }

  const backHref = `/dashboard/games/${encodeURIComponent(identifier)}`;

  if (host === null || server === null || draft === null) {
    return (
      <div className="space-y-4">
        <BackLink href={host === null ? '/dashboard/games' : backHref} />
        <StatusMessage kind="error">
          {game.error ?? list.error ?? 'This game is not hosted by a dedicated server whose settings can be changed.'}
        </StatusMessage>
      </div>
    );
  }

  const stored = draftOf(server);
  const settings = settingsOf(draft);
  const storedSettings = settingsOf(stored);
  const dirty = Object.keys(settings).some((name) => !sameSetting(name, settings[name], storedSettings[name]));
  const problem = rotationProblem(draft.rounds);
  const rules = rulesInRotation(draft.rounds);
  const defaultBank = parseTimerBank(String(server.defaults.ruleTimers ?? ''));
  // A game server that predates the setting does not offer it, and would not keep it.
  const offersWeapons = (list.data?.settings ?? []).some((setting) => setting.name === 'weaponRestrictions');

  // A change ends the last save's notice, which no longer describes what is on the page.
  const editDraft = (change: (current: Draft) => Draft) => {
    setOutcome(null);
    setDraft((current) => (current === null ? current : change(current)));
  };

  const setValue = (name: string, value: unknown) =>
    editDraft((current) => ({ ...current, values: { ...current.values, [name]: value } }));

  // The settings are read back after a save, and the draft opens again on them.
  const saving = busy || list.loading;

  async function save() {
    if (server === null || draft === null) {
      return;
    }

    setBusy(true);
    setError(null);
    setOutcome(null);

    // Only what differs from the deployment's value is an override, so a setting
    // put back to its default stops being one.
    const overrides: Record<string, unknown> = {};
    const next = settingsOf(draft);
    // A room with bots records no stats, whether bots were turned on here or by the
    // deployment's defaults; the backend holds a change that turns them on to the same.
    if (next.botsEnabled === true && typeof next.recordStats === 'boolean') {
      next.recordStats = false;
    }
    for (const setting of list.data?.settings ?? []) {
      const value = next[setting.name];
      if (value !== undefined && !sameSetting(setting.name, value, server.defaults[setting.name])) {
        overrides[setting.name] = value;
      }
    }

    try {
      const reply = await apiRequest<SaveReply>(
        `/api/gameplay-servers/${encodeURIComponent(server.characterName)}/settings`,
        { method: 'PUT', body: { overrides } },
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
      list.reload();
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6 pb-48 sm:pb-40">
      <div className="space-y-2">
        <BackLink href={backHref} />
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="mgo-title min-w-0 truncate text-3xl sm:text-4xl">{host.name}</h1>
          <Badge variant="secondary">Dedicated server</Badge>
        </div>
        <p className="text-base text-muted-foreground">
          Changes are applied once every player has left the room; the server then restarts on them.
          {server.updatedAt === null ? null : ` Last changed ${formatDate(server.updatedAt)}.`}
        </p>
      </div>

      {/* The three sections are the row the game's own page draws — Teams, Map &
          rules and Settings — with the same cut-corner tabs, because this is the
          same game read another way and a reader arriving here from the game page
          should not be handed a different-looking set of choices for the same kind
          of thing. The triggers are sized by their labels rather than stretched to
          fill the row, which is the one visual difference the tab primitive would
          otherwise impose. */}
      <Tabs defaultValue="room">
        <TabsList className="w-auto">
          <TabsTrigger value="room" className="flex-none">
            Room
          </TabsTrigger>
          <TabsTrigger value="rotation" className="flex-none">
            Rotation
          </TabsTrigger>
          <TabsTrigger value="modes" className="flex-none">
            Modes
          </TabsTrigger>
          {offersWeapons ? (
            <TabsTrigger value="weapons" className="flex-none">
              Weapons
            </TabsTrigger>
          ) : null}
        </TabsList>

        <TabsContent value="room">
          <RoomSettingsPanel rules={rules} values={draft.values} defaults={server.defaults} ranges={ranges} onChange={setValue} />
        </TabsContent>

        <TabsContent value="rotation" className="space-y-3">
          <RotationEditor rounds={draft.rounds} onChange={(rounds) => editDraft((current) => ({ ...current, rounds }))} />
          {problem === null ? null : <StatusMessage kind="error">{problem}</StatusMessage>}
        </TabsContent>

        <TabsContent value="modes">
          <ModeSettingsPanel
            rules={rules}
            bank={draft.bank}
            defaultBank={defaultBank}
            values={draft.values}
            defaults={server.defaults}
            ranges={ranges}
            onBankChange={(index, value) =>
              editDraft((current) => ({
                ...current,
                bank: current.bank.map((word, position) => (position === index ? value : word)),
              }))
            }
            onValueChange={setValue}
          />
        </TabsContent>

        {offersWeapons ? (
          <TabsContent value="weapons">
            <WeaponRestrictionsPanel
              value={draft.values.weaponRestrictions}
              defaultValue={server.defaults.weaponRestrictions}
              onChange={(value) => setValue('weaponRestrictions', value)}
            />
          </TabsContent>
        ) : null}
      </Tabs>

      {/* The actions and what came of them stay in view on a long tab, so neither the save
          nor its answer is ever a scroll away. The bar starts where the sidebar ends. */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur lg:left-72">
        {error === null && outcome === null ? null : (
          <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 pt-3">
            <div className="min-w-0 flex-1">
              <StatusMessage kind={error === null ? 'success' : 'error'}>{error ?? outcome}</StatusMessage>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Dismiss"
              onClick={() => {
                setError(null);
                setOutcome(null);
              }}
            >
              <X aria-hidden="true" />
            </Button>
          </div>
        )}
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
          <p className="mr-auto text-sm text-muted-foreground">
            {saving ? 'Saving…' : problem !== null ? problem : dirty ? 'Unsaved changes.' : 'No changes.'}
          </p>
          <Button
            type="button"
            variant="ghost"
            disabled={saving}
            onClick={() => editDraft(() => draftOf({ ...server, overrides: {} }))}
            title="Put every setting back to the deployment's value"
          >
            <RotateCcw aria-hidden="true" />
            Use the defaults
          </Button>
          <Button type="button" variant="ghost" disabled={saving || !dirty} onClick={() => editDraft(() => stored)}>
            Discard
          </Button>
          <Button type="button" disabled={saving || !dirty || problem !== null} onClick={() => void save()}>
            <Save aria-hidden="true" />
            Save
          </Button>
        </div>
      </div>
    </div>
  );
}

/** The way back to the game's page. */
function BackLink({ href }: { href: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1.5 text-sm text-mgo-teal hover:text-mgo-orange">
      <ArrowLeft className="size-4" aria-hidden="true" />
      Back to the game
    </Link>
  );
}
