'use client';

import { useRouter } from 'next/navigation';
import { CharacterAddressEditor } from './CharacterAddressEditor';

/**
 * The address editor on a page that is rendered on the server.
 *
 * `CharacterAddressEditor` reports a finished write to its caller, and the list of
 * characters answers that by reading itself again. A server-rendered page cannot do
 * that: its character arrives with the render, so the caller it gets is
 * `router.refresh()`, which asks the server for the page again with the write now
 * part of it.
 *
 * It is the same editor either way, down to the Change and Detect buttons. Only the
 * way each page hears that a write landed differs.
 */
export function CharacterAddressSection({
  characterId,
  address,
  className,
}: {
  characterId: number;
  /** `ip:port`, or null when the character has no connection row yet. */
  address: string | null;
  /** The band's spacing and fill, for a page whose bands are wider than a card's. */
  className?: string;
}) {
  const router = useRouter();

  return (
    <CharacterAddressEditor
      characterId={characterId}
      address={address}
      className={className}
      onChanged={() => router.refresh()}
    />
  );
}
