'use client';

import { Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest, describeError } from '../api';
import { LoadingBlock, Panel, SectionHeading, formatDate } from '../components/DataDisplay';
import { StatusMessage } from '../components/StatusMessage';
import { SettingRow, SwitchField } from '../components/settings/SettingControls';
import { Button } from '../components/ui/button';
import { useApiResource } from '../components/useApiResource';
import { GlobalSettingGroups, type GlobalSetting, type GlobalSettingList } from '../lib/globalSettings';

/** The time of the latest change to any setting, or nothing when nobody has made one. */
function latestChange(settings: GlobalSetting[]): string | null {
  const times = settings.flatMap((setting) => (setting.updatedAt === null ? [] : [setting.updatedAt]));

  return times.sort((left, right) => Date.parse(left) - Date.parse(right)).at(-1) ?? null;
}

/**
 * The settings of the whole game, for the staff.
 *
 * Only what was changed here is sent, so two people on the page at once do not undo
 * each other's settings. A player who is already in a lobby keeps what they have until
 * they enter one again, which is when the game server tells the client.
 */
export function GlobalSettingsPage() {
  const { data, error, loading } = useApiResource<GlobalSettingList>('/api/admin/global-settings');
  const [settings, setSettings] = useState<GlobalSetting[] | null>(null);
  const [changes, setChanges] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [outcome, setOutcome] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (data !== null) {
      setSettings(data.settings);
    }
  }, [data]);

  if (error !== null) {
    return (
      <div className="space-y-6">
        <SectionHeading title="Global settings" kicker="Admin" />
        <StatusMessage kind="error">{error}</StatusMessage>
      </div>
    );
  }

  if (loading || settings === null) {
    return <LoadingBlock centered />;
  }

  const byName = new Map(settings.map((setting) => [setting.name, setting]));
  const isOn = (name: string) => changes[name] ?? byName.get(name)?.enabled ?? false;
  const dirty = Object.keys(changes).length > 0;
  const changedAt = latestChange(settings);

  // A setting put back to what is stored stops being a change.
  const change = (setting: GlobalSetting, enabled: boolean) => {
    setOutcome(null);
    setChanges(({ [setting.name]: _, ...rest }) =>
      enabled === setting.enabled ? rest : { ...rest, [setting.name]: enabled },
    );
  };

  async function save() {
    setSaving(true);
    setOutcome(null);

    try {
      const reply = await apiRequest<GlobalSettingList>('/api/admin/global-settings', {
        method: 'PUT',
        body: { settings: changes },
      });
      setSettings(reply.settings);
      setChanges({});
      setOutcome({ kind: 'success', message: 'Saved. Players get the change the next time they enter a lobby.' });
    } catch (caught) {
      setOutcome({ kind: 'error', message: describeError(caught) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 pb-48 sm:pb-40">
      <div>
        <SectionHeading title="Global settings" kicker="Admin" className="mb-2" />
        <p className="text-base text-muted-foreground">
          These apply to every player and every lobby, from the next time a player enters one.
          {changedAt === null ? null : ` Last changed ${formatDate(changedAt)}.`}
        </p>
      </div>

      {GlobalSettingGroups.map((group) => (
        <Panel key={group.title} title={group.title}>
          {group.settings.map(({ name, label, hint, requires }) => {
            const setting = byName.get(name);
            // A game server that predates a setting does not offer it, and would refuse it.
            if (setting === undefined) {
              return null;
            }

            const available = requires === undefined || isOn(requires);
            const enabled = isOn(name);

            return (
              <SettingRow
                key={name}
                label={label}
                hint={hint}
                changedFrom={enabled === setting.enabledByDefault ? null : setting.enabledByDefault ? 'On' : 'Off'}
              >
                <SwitchField
                  label={label}
                  checked={enabled && available}
                  disabled={saving || !available}
                  onChange={(checked) => change(setting, checked)}
                />
              </SettingRow>
            );
          })}
        </Panel>
      ))}

      {/* The bar stays in view and starts where the sidebar ends, as on a game's settings. */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur lg:left-72">
        {outcome === null ? null : (
          <div className="mx-auto max-w-6xl px-4 pt-3">
            <StatusMessage kind={outcome.kind}>{outcome.message}</StatusMessage>
          </div>
        )}
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
          <p className="mr-auto text-sm text-muted-foreground">
            {saving ? 'Saving…' : dirty ? 'Unsaved changes.' : 'No changes.'}
          </p>
          <Button
            type="button"
            variant="ghost"
            disabled={saving || !dirty}
            onClick={() => {
              setChanges({});
              setOutcome(null);
            }}
          >
            Discard
          </Button>
          <Button type="button" disabled={saving || !dirty} onClick={() => void save()}>
            <Save aria-hidden="true" />
            Save
          </Button>
        </div>
      </div>
    </div>
  );
}
