'use client';

import { Lock, LockOpen } from 'lucide-react';
import { formatWeaponRestrictions, parseWeaponRestrictions, WeaponGroups } from '../../lib/weaponRestrictions';
import { Button } from '../ui/button';
import { SettingRow, SwitchField } from './SettingControls';

/**
 * The room's weapon restrictions: every weapon, attachment and item mgo2pc.com
 * lists, in its five groups. A locked weapon cannot be chosen by anyone in the room; with
 * nothing locked the restrictions are off.
 */
export function WeaponRestrictionsPanel({
  value,
  defaultValue,
  onChange,
}: {
  value: unknown;
  defaultValue: unknown;
  onChange: (value: string) => void;
}) {
  const locked = parseWeaponRestrictions(value);
  const lockedByDefault = parseWeaponRestrictions(defaultValue);
  const write = (next: Set<string>) => onChange(formatWeaponRestrictions(next));

  const toggle = (key: string, lock: boolean) => {
    const next = new Set(locked);
    if (lock) {
      next.add(key);
    } else {
      next.delete(key);
    }
    write(next);
  };

  const setGroup = (keys: string[], lock: boolean) => {
    const next = new Set(locked);
    for (const key of keys) {
      if (lock) {
        next.add(key);
      } else {
        next.delete(key);
      }
    }
    write(next);
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {locked.size === 0
          ? 'Weapon restrictions are off: everything can be chosen.'
          : `${locked.size} ${locked.size === 1 ? 'entry is' : 'entries are'} locked for everyone in the room.`}
      </p>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {WeaponGroups.map((group) => {
          const keys = group.weapons.map((weapon) => weapon.key);
          return (
            <section key={group.label} className="mgo-panel px-4 py-2">
              <div className="flex items-center justify-between gap-2 py-2">
                <h3 className="font-label text-sm uppercase tracking-[0.14em] text-mgo-teal">{group.label}</h3>
                <div className="flex gap-1">
                  <Button type="button" size="sm" variant="ghost" onClick={() => setGroup(keys, true)}>
                    <Lock aria-hidden="true" />
                    All lock
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setGroup(keys, false)}>
                    <LockOpen aria-hidden="true" />
                    All unlock
                  </Button>
                </div>
              </div>
              {group.weapons.map((weapon) => (
                <SettingRow
                  key={weapon.key}
                  label={weapon.label}
                  changedFrom={
                    locked.has(weapon.key) === lockedByDefault.has(weapon.key)
                      ? null
                      : lockedByDefault.has(weapon.key)
                        ? 'Locked'
                        : 'Open'
                  }
                >
                  <SwitchField
                    checked={locked.has(weapon.key)}
                    label={`Lock ${weapon.label}`}
                    onChange={(lock) => toggle(weapon.key, lock)}
                  />
                </SettingRow>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}
