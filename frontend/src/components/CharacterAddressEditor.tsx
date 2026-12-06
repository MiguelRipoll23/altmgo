'use client';

import { Globe, LocateFixed, Pencil } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { apiRequest, describeError } from '../api';
import { detectExternalAddress } from '../externalAddress';
import { readSessionToken } from '../session';
import { cn } from '../lib/utils';
import { Button } from './ui/button';
import { Input } from './ui/input';

/**
 * The external address one character is published at, and the way to change it.
 *
 * The sign-in publishes the address the browser detects from outside the network.
 * That is the console's address for most players and the wrong one for a player
 * whose browser and console reach the internet by different routes, so the address
 * can be typed instead, or detected again.
 *
 * It sits outside the card's link so typing in it never opens the character.
 */
export function CharacterAddressEditor({
  characterId,
  address,
  onChanged,
  className,
}: {
  characterId: number;
  /** `ip:port`, or null when the character has no connection row yet. */
  address: string | null;
  onChanged: () => void;
  /**
   * The band's own spacing and fill, for a host whose bands are wider or drawn on a
   * different surface than a card's. The rule above it stays: it is what separates
   * the address from the figures it belongs to.
   */
  className?: string;
}) {
  const [ip = '', port = ''] = address === null ? [] : splitAddress(address);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(ip);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (address === null) {
    return (
      <p
        className={cn(
          'flex items-center gap-2 border-t border-border bg-black/30 px-4 py-3 text-sm text-muted-foreground',
          className,
        )}
      >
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

  /*
   * The address is asked of a service outside the network first, because the one
   * this request would arrive from is the tailnet's when the browser is on it, and
   * a host published at a tailnet address is a host nobody outside it can join.
   */
  function detect() {
    void send(
      detectExternalAddress().then((address) =>
        apiRequest(`/api/account/characters/${characterId}/address/detect`, {
          method: 'POST',
          body: { address },
          token: readSessionToken(),
        }),
      ),
    );
  }

  return (
    <div className={cn('space-y-2 border-t border-border bg-black/30 px-4 py-3', className)}>
      <p className="mgo-label text-[11px]">External address</p>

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
              title="Use this browser's public address"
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
