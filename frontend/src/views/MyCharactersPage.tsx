'use client';

import { LoadingBlock, SectionHeading } from '../components/DataDisplay';
import { CharacterCard, type OwnedCharacter } from '../components/CharacterCard';
import { StatusMessage } from '../components/StatusMessage';
import { useApiResource } from '../components/useApiResource';

/**
 * The characters this account owns, and what the game makes of each of them.
 *
 * It sits after the overview because it is the next question a returning player
 * has: the overview says the server is up and what address this account publishes,
 * and this says who they are publishing it as. Everything on a card is a number the
 * game already keeps — the experience the client's level is walked out of, the rank
 * the client's title badge is drawn from, the reward total — so each card is showing
 * the same character the client would, and the derivations live in one module
 * beside the tables they walk.
 *
 * The rank is drawn as its animal rather than as a number. A rank of 12 is a
 * storage identifier; an Owl is what the client shows.
 *
 * The characters are cards rather than a table: a character is a handful of figures
 * that belong together and are read one at a time. The card itself is drawn in
 * `CharacterCard`, in the news panel's palette, with the orange accent kept for
 * hover. The one write is the external address under each card, which a player whose
 * console sits behind a different route can correct here.
 */
export function MyCharactersPage() {
  const { data, error, loading, reload } = useApiResource<{ characters: OwnedCharacter[] }>(
    '/api/account/characters',
  );

  const characters = data?.characters ?? [];

  return (
    <div className="space-y-6">
      <SectionHeading title="Characters" />

      {error === null ? null : <StatusMessage kind="error">{error}</StatusMessage>}

      {characters.length === 0 ? (
        loading ? (
          <LoadingBlock centered />
        ) : (
          <p className="text-base text-muted-foreground">
            This account has no characters yet. Create one in the client.
          </p>
        )
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {characters.map((character) => (
            <CharacterCard key={character.id} character={character} onChanged={reload} />
          ))}
        </ul>
      )}
    </div>
  );
}
