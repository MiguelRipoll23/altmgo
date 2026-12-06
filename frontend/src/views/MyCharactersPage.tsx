'use client';

import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { LoadingBlock, SectionHeading, formatNumber } from '../components/DataDisplay';
import { CharacterAddressEditor } from '../components/CharacterAddressEditor';
import { RankEmblem } from '../components/RankEmblem';
import { StatusMessage } from '../components/StatusMessage';
import { useApiResource } from '../components/useApiResource';
import { Badge } from '../components/ui/badge';
import {
  MaximumLevel,
  characterGrade,
  characterLevelProgress,
  characterTitle,
} from '../lib/game';

/**
 * One of the caller's own characters, as the game would draw it.
 */
type OwnedCharacter = {
  id: number;
  name: string;
  rank: number;
  experience: number;
  totalRewards: number;
  comment: string;
  lastSeenAt: string | null;
  publicAddress: string | null;
  clan: { name: string; rank: number } | null;
};

/**
 * The characters this account owns, and what the game makes of each of them.
 *
 * It sits after the overview because it is the next question a returning player
 * has: the overview says the server is up and what address this account publishes,
 * and this says who they are publishing it as. Everything on the page is a number
 * the game already keeps — the experience the client's level is walked out of, the
 * rank the client's title badge is drawn from, the reward total its card prints —
 * so the page is showing the same character the client would, and the derivations
 * live in one module beside the tables they walk.
 *
 * The rank is drawn as its animal and as the animal's own emblem. A rank of 12 is
 * a storage identifier; an Owl is what the client shows, and a dashboard that
 * printed the number would be reporting the format rather than the rank. The
 * picture beside it is the one mgo2pc.com publishes for that rank, so the card and
 * the site a player checks agree on what the rank looks like as well as on its name.
 *
 * The grade is the letter the same points are worth on the ladder the site stamps a
 * character with, which is a coarser ladder than the level: two characters on the
 * same level can hold different letters, and the card shows both rather than
 * letting the level stand in for the grade it does not determine.
 *
 * The characters are cards rather than a table, on the same reasoning as the
 * Survival teams and the tournament's fixtures: a character is a handful of figures
 * that belong together and are read one at a time, and a table of them asks a
 * reader to hold seven columns in their head to answer "how far along is this one".
 * Each card is the character's own page, so the whole card is the link — a
 * character is something a player pastes, and a card whose link is its name is a
 * card that can only be shared from one small part of itself.
 *
 * The one write is the external address under each card: the address other
 * players connect to, which the sign-in sets from the browser and a player whose
 * console sits behind a different route can correct here. Everything else about a
 * character is created, renamed and levelled in the client.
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
        <ul className="grid gap-3 sm:grid-cols-2">
          {characters.map((character) => (
            <li
              key={character.id}
              className="group mgo-news-card flex h-full flex-col gap-3 rounded-xl px-4 py-4"
            >
              <Link
                href={`/dashboard/characters/${character.id}`}
                className="group flex flex-1 flex-col gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-extrabold tracking-tight text-foreground">
                    {character.name}
                  </h2>
                  {character.clan === null ? null : (
                    // `verbatim`: a clan names itself, so the badge shows the name
                    // as its owner wrote it rather than shouting it. The badge's
                    // uppercase is right for the states the dashboard words itself
                    // and wrong for the one thing on this card a person typed.
                    <Badge variant="secondary" verbatim>
                      {character.clan.name}
                    </Badge>
                  )}
                </div>

                <div className="flex items-baseline gap-2">
                  <p className="text-2xl font-extrabold tracking-tight text-foreground">
                    Level {formatNumber(characterLevelProgress(character.experience).level)}
                  </p>
                  <p className="text-base text-muted-foreground">
                    {formatNumber(character.experience)} exp
                  </p>
                </div>

                <LevelBar experience={character.experience} />

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-base">
                  <CharacterTitleCell rank={character.rank} />
                  <span className="flex items-baseline gap-1.5">
                    <span className="mgo-label text-sm">Grade</span>
                    <span className="font-display text-lg font-bold leading-none text-mgo-orange">
                      {characterGrade(character.experience)}
                    </span>
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    {formatNumber(character.totalRewards)} rewards
                  </span>
                </div>

                <span className="mt-auto inline-flex items-center gap-1.5 text-base font-medium text-mgo-teal transition-colors group-hover:text-mgo-orange">
                  See the character
                  <ChevronRight className="size-4 transition group-hover:translate-x-0.5" />
                </span>
              </Link>

              <CharacterAddressEditor
                characterId={character.id}
                address={character.publicAddress}
                onChanged={reload}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * The level bar, at the height a card can carry.
 *
 * It is the gauge the client draws under a character: the list has six figures per
 * character and the bar is the one of them that cannot be read as a number, so it
 * is the one thing here that shows progress rather than stating a fact. The detail
 * page is where the level is written out beside it.
 */
function LevelBar({ experience }: { experience: number }) {
  const { level, ratio } = characterLevelProgress(experience);

  return (
    <div
      role="meter"
      aria-valuenow={level}
      aria-valuemin={0}
      aria-valuemax={MaximumLevel}
      aria-label="Level"
      className="h-1.5 w-full overflow-hidden rounded-full bg-black/40"
    >
      <div
        className="h-full rounded-full bg-[#86a9ad] transition-[width,background-color] duration-300 group-hover:bg-mgo-orange"
        style={{ width: `${Math.round(ratio * 100)}%` }}
      />
    </div>
  );
}

/**
 * A character's rank, drawn as its emblem and its animal.
 *
 * The name is always written, even where an emblem is: the emblem is a picture 20px
 * across in a list, and a reader who does not know the set by sight needs the word
 * beside it. A character with no rank says so in the same muted voice a missing
 * figure uses, because having none is a fact about the character rather than a
 * failed read.
 */
export function CharacterTitleCell({ rank }: { rank: number }) {
  return (
    <span className="flex items-center gap-1.5">
      <RankEmblem rank={rank} className="size-8" />
      <span className={rank === 0 ? 'text-muted-foreground' : 'text-foreground'}>
        {characterTitle(rank)}
      </span>
    </span>
  );
}
