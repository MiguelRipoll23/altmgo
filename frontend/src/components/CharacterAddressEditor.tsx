'use client';

import { Globe, LocateFixed, Pencil } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { apiRequest, describeError } from '../api';
import { readSessionToken } from '../session';
import { Button } from './ui/button';
import { Input } from './ui/input';

/**
 * The external address one character is published at, and the way to change it.
 *
 * The sign-in writes the address the browser was seen at. That is the console's
 * address for most players and the wrong one for a player whose browser and console
 * reach the internet by different routes, so the address can be typed instead, or
 * set back to the one this browser is seen at.
 *
 * It sits outside the card's link so typing in it never opens the character.
 */
export function CharacterAddressEditor({
  characterId,
  address,
  onChanged,
}: {
  characterId: number;
  /** `ip:port`, or null when the character has no connection row yet. */
  address: string | null;
  onChanged: () => void;
}) {
  const [ip = '', port = ''] = address === null ? [] : splitAddress(address);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(ip);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (address === null) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Globe className="size-3.5 shrink-0" aria-hidden="true" />
        No connection yet — play a game with this character first.
      </p>
    );
  }

  async function send(request: Promise<unknown>) {
    setBusy(true);
    setError(null);

    try {
      await request;
      setEditing(false);
      onChanged();
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      setBusy(false);
    }
  }

  function save(event: FormEvent) {
    event.preventDefault();
    void send(
      apiRequest(`/api/account/characters/${characterId}/address`, {
        method: 'PUT',
        body: { address: draft.trim() },
        token: readSessionToken(),
      }),
    );
  }

  function detect() {
    void send(
      apiRequest(`/api/account/characters/${characterId}/address/detect`, {
        method: 'POST',
        token: readSessionToken(),
      }),
    );
  }

  return (
    <div className="space-y-2 border-t border-border pt-3">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/75">
        External address
      </p>

      {editing ? (
        <form onSubmit={save} className="flex flex-wrap items-center gap-2">
          <Input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            inputMode="decimal"
            autoComplete="off"
            spellCheck={false}
            placeholder="203.0.113.7"
            aria-label="External IPv4 address"
            aria-invalid={error === null ? undefined : true}
            className="h-9 w-44 font-mono text-base"
            autoFocus
          />
          <span className="font-mono text-sm text-muted-foreground">:{port}</span>
          <Button type="submit" size="sm" disabled={busy}>
            Save
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={() => {
              setEditing(false);
              setDraft(ip);
              setError(null);
            }}
          >
            Cancel
          </Button>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 font-mono text-base text-info">
            <Globe className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="text-foreground">{ip}</span>
            <span className="text-muted-foreground">:{port}</span>
          </span>
          <span className="ml-auto flex gap-1">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setDraft(ip);
                setEditing(true);
              }}
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              Change
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={detect}
              title="Use the address this browser is seen at"
            >
              <LocateFixed className="size-3.5" aria-hidden="true" />
              Detect
            </Button>
          </span>
        </div>
      )}

      {error === null ? null : <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

/** Splits `ip:port` at the last colon; the game only stores IPv4, so there is one. */
function splitAddress(address: string): [string, string] {
  const separator = address.lastIndexOf(':');

  return separator < 0 ? [address, ''] : [address.slice(0, separator), address.slice(separator + 1)];
}
