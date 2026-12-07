'use client';

import { ChevronRight, Clock3, Trophy, Users } from 'lucide-react';
import Link from 'next/link';
import { SectionHeading, formatDate, formatNumber } from '../components/DataDisplay';
import { CharacterAddressEditor } from '../components/CharacterAddressEditor';
import { ClanEmblem } from '../components/ClanEmblem';
import { RankEmblem } from '../components/RankEmblem';
import { StatusMessage } from '../components/StatusMessage';
import { useApiResource } from '../components/useApiResource';
import {
  MaximumLevel,
  characterGrade,
  characterLevelProgress,
  rankEmblem,
} from '../lib/game';

/**
 * One of the caller's own characters, as the game would draw it.
 *
 * The clan's id and emblem flag are optional because they are the newer half of this
 * answer: a backend that predates them sends the name alone, and the card then shows
 * the name without an emblem to ask for.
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
  clan: { name: string; id?: number; hasEmblem?: boolean } | null;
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
 * The clan is drawn as its emblem, and the emblem is the card's portrait rather
 * than a mark in a row of figures: a character is recognised by the clan they wear
 * before anything on the card is read, and a square 24px across in a metadata line
 * is a detail on a card instead of the card's face. A character in no clan draws no
 * portrait, as a clan that has drawn no emblem draws the flag the directory's cards
 * draw.
 *
 * The rank is stamped in the card's corner, beside the grade and in the same block:
 * a stencilled RANK over the animal's emblem, which is the whole statement of the
 * rank and not a caption beside the character's name. The two ratings sit together
 * at the top of the card because they are the same kind of figure — something the
 * character is, rather than something they have done — and a rank the site publishes
 * no artwork for draws no stamp at all rather than a box holding only its label.
 *
 * The grade is the letter the same points are worth on the ladder the site stamps a
 * character with, which is a coarser ladder than the level: two characters on the
 * same level can hold different letters, and the card shows both rather than
 * letting the level stand in for the grade it does not determine. It sits in the
 * corner as a stamp — its own block, on its own tint — because it is the one figure
 * on the card that is a rating rather than a quantity, and a rating reads as one
 * when it is set apart from the numbers beside it.
 *
 * The clan's name is written out on the line under the character's own as plain text,
 * in the casing the clan typed, and its emblem is the portrait beside it — a list of
 * a player's characters is a list of the clans they belong to, and a clan is
 * recognised by the square it drew before its name is read. A character in no clan
 * keeps the portrait square as a placeholder, so every card has the same shape.
 *
 * The characters are cards rather than a table, on the same reasoning as the
 * Survival teams and the tournament's fixtures: a character is a handful of figures
 * that belong together and are read one at a time, and a table of them asks a
 * reader to hold seven columns in their head to answer "how far along is this one".
 * Each card is the character's own page, so the whole card is the link — a
 * character is something a player pastes, and a card whose link is its name is a
 * card that can only be shared from one small part of itself.
 *
 * The foot of the card carries the two facts that date a character rather than
 * describe it — the reward total and when the game last saw it — because "how far
 * along" and "still played" are the two questions a player asks of their own list.
 * Last seen is read from the card rather than the detail page for that reason: it
 * is the only thing here that changes when the character is not being played.
 *
 * The one write is the external address under each card: the address other
 * players connect to, which the sign-in sets from the browser and a player whose
 * console sits behind a different route can correct here. It is drawn as a band
 * with its own fill so it reads as a control attached to the card rather than as
 * another line of the character — it sits outside the card's link, so typing in it
 * never opens the character. Everything else about a character is created,
 * renamed and levelled in the client.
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
          // The blocks are the size and grid of the cards they stand in for, so the
          // page does not reflow under the reader when the characters arrive.
          <div aria-hidden="true" className="grid gap-4 sm:grid-cols-2">
            <div className="h-60 animate-pulse rounded-xl bg-muted/30" />
            <div className="h-60 animate-pulse rounded-xl bg-muted/30" />
          </div>
        ) : (
          <p className="text-base text-muted-foreground">
            This account has no characters yet. Create one in the client.
          </p>
        )
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {characters.map((character) => (
            <li
              key={character.id}
              className="group mgo-news-card flex h-full flex-col"
            >
              <Link
                href={`/dashboard/characters/${character.id}`}
                className="flex flex-1 flex-col gap-4 px-4 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
              >
                <div className="flex items-start gap-3">
                  {/* The clan is the card's face: a character is recognised by the
                      square their clan drew before anything is read. A character in
                      no clan keeps the square, drawn as the placeholder the site's
                      missing pictures use, so the cards keep one shape. */}
                  {character.clan === null || character.clan.id === undefined ? (
                    <div
                      aria-hidden="true"
                      className="flex size-14 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/20"
                    >
                      <Users className="size-6 text-muted-foreground/50" />
                    </div>
                  ) : (
                    <ClanEmblem
                      clanId={character.clan.id}
                      name={character.clan.name}
                      hasEmblem={character.clan.hasEmblem === true}
                      size="size-14"
                    />
                  )}

                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-lg font-extrabold tracking-tight text-white">
                      {character.name}
                    </h2>

                    {/* `verbatim`: a clan names itself, so the name is set in its
                        owner's casing. The card's stencilled uppercase is right for
                        the labels the dashboard words itself and wrong for the one
                        thing on this card a person typed. */}
                    {character.clan === null ? null : (
                      <p className="mt-1 max-w-full truncate text-sm text-muted-foreground">
                        {character.clan.name}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-start gap-1.5">
                    <RankStamp rank={character.rank} />
                    <GradeStamp grade={characterGrade(character.experience)} />
                  </div>
                </div>

                <div>
                  <div className="flex items-end justify-between gap-2">
                    <p className="flex items-baseline gap-1.5">
                      <span className="mgo-label text-xs">Level</span>
                      <span className="font-display text-2xl font-extrabold leading-none tabular-nums text-white">
                        {formatNumber(characterLevelProgress(character.experience).level)}
                      </span>
                      <span className="text-sm tabular-nums text-muted-foreground">
                        / {formatNumber(MaximumLevel)}
                      </span>
                    </p>

                    <p className="text-sm tabular-nums text-muted-foreground">
                      {formatNumber(character.experience)} exp
                    </p>
                  </div>

                  <div className="mt-2">
                    <LevelBar experience={character.experience} />
                  </div>
                </div>

                <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-white/10 pt-3 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Trophy className="size-3.5 shrink-0 text-mgo-steel" aria-hidden="true" />
                    <span className="tabular-nums">
                      {formatNumber(character.totalRewards)} rewards
                    </span>
                  </span>

                  <span className="flex items-center gap-1.5">
                    <Clock3 className="size-3.5 shrink-0 text-mgo-steel" aria-hidden="true" />
                    {character.lastSeenAt === null
                      ? 'Never seen'
                      : `Last seen ${formatDate(character.lastSeenAt)}`}
                  </span>

                  <span className="ml-auto flex items-center gap-1 font-medium text-mgo-teal transition-colors group-hover:text-mgo-orange">
                    Stats
                    <ChevronRight
                      className="size-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </div>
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
 * The rank, stamped in the card's corner beside the grade.
 *
 * It is built as the grade is built: a stencilled label over the figure, in a block
 * on its own tint, so the card's two ratings are read as a pair before any of the
 * numbers. The tint is the teal the worn title used to be written in, which is the
 * rank's own colour on this site; the figure is the animal's emblem, and the stamp
 * is not drawn at all when the rank has no emblem to draw.
 */
function RankStamp({ rank }: { rank: number }) {
  if (rankEmblem(rank) === null) {
    return null;
  }

  return (
    <div className="flex flex-col items-center border border-mgo-teal/40 bg-mgo-teal/10 px-2.5 py-1.5 text-center">
      <span className="font-label text-[10px] leading-none uppercase tracking-[0.14em] text-mgo-teal/80">
        Rank
      </span>
      {/* The emblem is the height of the grade letter beside it — 20px — so the two
          stamps sit on one line and share a top and bottom edge. */}
      <RankEmblem rank={rank} className="mt-1 size-5" />
    </div>
  );
}

/**
 * The grade, stamped in the card's corner.
 *
 * It is a block rather than a word in the figures row because the grade is a
 * rating and the figures beside it are quantities: the tint and the edge are what
 * say so before the letter is read, and a reader comparing two characters sees the
 * higher letter move before they compare any numbers. The label above it is the
 * same stencilled word the details band prints, so the two pages name the same
 * figure the same way.
 */
function GradeStamp({ grade }: { grade: string }) {
  return (
    <div className="flex shrink-0 flex-col items-center border border-mgo-orange/40 bg-mgo-orange/10 px-2.5 py-1.5 text-center">
      <span className="font-label text-[10px] leading-none uppercase tracking-[0.14em] text-mgo-orange/80">
        Grade
      </span>
      <span className="mt-1 font-display text-xl font-extrabold leading-none text-mgo-orange">
        {grade}
      </span>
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
      className="h-2 w-full overflow-hidden bg-black/40"
    >
      <div
        className="h-full bg-[#86a9ad] transition-[width,background-color] duration-300 group-hover:bg-mgo-orange"
        style={{ width: `${Math.round(ratio * 100)}%` }}
      />
    </div>
  );
}
