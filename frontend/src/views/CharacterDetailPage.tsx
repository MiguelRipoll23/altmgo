import { ChevronLeft, Clock3, Trophy } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { CharacterAddressSection } from '../components/CharacterAddressSection';
import { ClanEmblem } from '../components/ClanEmblem';
import { formatDate, formatNumber } from '../components/DataDisplay';
import { RankEmblem } from '../components/RankEmblem';
import { StatusMessage } from '../components/StatusMessage';
import { StatsPager, type StatLine } from '../components/profile/StatsPager';
import {
  MaximumLevel,
  characterGrade,
  characterLevelProgress,
  characterTitle,
  nextGrade,
} from '../lib/game';
import { ruleName } from '../lib/gameModes';
import { cn } from '../lib/utils';

/**
 * The clan a character belongs to, as the character's read carries it.
 *
 * The id and the emblem flag are optional because they are the newer half of this
 * answer: an older backend sent the name alone, and a row that cannot name its clan's
 * record draws the name rather than an emblem nothing can be asked for.
 */
type ClanSummary = {
  name: string;
  /** The clan's own record, which is what its emblem is fetched from. */
  id?: number;
  hasEmblem?: boolean;
};

/** One of the caller's own characters, as this page reads it. */
export type OwnedCharacter = {
  id: number;
  name: string;
  rank: number;
  experience: number;
  totalRewards: number;
  comment: string;
  lastSeenAt: string | null;
  /** `ip:port` other players connect to, or null before the game has seen it. */
  publicAddress: string | null;
  clan: ClanSummary | null;
};

/** One finished round, newest first. */
export type RecentRound = {
  id: number;
  gameId: number;
  rule: number;
  won: boolean;
  kills: number;
  deaths: number;
  score: number;
  seconds: number;
  createdAt: string;
};

/** Seconds as the game prints play time: `00:00:00`. */
function playTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;

  return [hours, minutes, rest].map((part) => String(part).padStart(2, '0')).join(':');
}

/**
 * One of the account's characters, drawn as the game's Personal Stats screen and
 * rendered on the server: NAME and CLAN across the top, then GRADE, LEVEL, TOTAL
 * REWARD and TIME, the comment, and the battle record paged by rule.
 *
 * Grade and rank are two different things and are drawn as two: the rampant emblem
 * with the animal's name beside the character's own name, and the letter grade on
 * its own in the figures band, with how many points the next letter takes. That is
 * how mgo2pc.com splits them, and the split is what the game means — the animal is
 * the title the character wears and the letter is what its points are worth.
 *
 * The clan is drawn as the clan, not as a word: its emblem beside its name, the same
 * emblem the directory puts on its card, because a clan is recognised by its emblem
 * before its name is read. The name leads to the clan's own record when the answer
 * carries its id.
 *
 * The external address is the one thing on this page a player can change, and it is
 * here rather than only on the list because a player who has opened a character to
 * check their figures is a player one control away from the address other people
 * join them at. It wants the character in front of it for the same reason: the
 * address belongs to the character, and correcting it from the character's own page
 * says which of their characters is being corrected. The write itself is the same
 * control the list uses — this page hears about it through the server render rather
 * than through reading the list again.
 *
 * The kicker above the title is the way back to the list, which is otherwise a link
 * at the foot of a page that can be several screens of battle record tall.
 */
export function CharacterDetailView({
  character,
  stats,
  recentRounds,
  error,
}: {
  character: OwnedCharacter | null;
  stats: StatLine[];
  recentRounds: RecentRound[];
  error: string | null;
}) {
  if (character === null) {
    return (
      <div className="space-y-4">
        <h1 className="mgo-title text-3xl">Personal Stats</h1>
        {error === null ? null : <StatusMessage kind="error">{error}</StatusMessage>}
        <p className="text-lg text-muted-foreground">That character could not be read.</p>
      </div>
    );
  }

  const total = stats.find((line) => line.rule === null);
  const { level, ratio, atCeiling } = characterLevelProgress(character.experience);
  const grade = characterGrade(character.experience);
  const next = nextGrade(character.experience);

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/dashboard/characters"
          className="mgo-label inline-flex items-center gap-1 text-sm transition-colors hover:text-white"
        >
          <ChevronLeft className="size-3.5" aria-hidden="true" />
          Characters
        </Link>
        <h1 className="mgo-title mt-1 text-3xl sm:text-4xl">Personal Stats</h1>
      </div>

      <section className="mgo-panel">
        <div className="grid gap-px bg-border/50 sm:grid-cols-[2fr_1fr]">
          <Field label="Name">
            <RankEmblem rank={character.rank} className="size-20" />
            <span className="ml-3 flex min-w-0 flex-col self-center">
              <span className="truncate text-3xl font-semibold text-white sm:text-4xl">
                {character.name}
              </span>
              <span className="mt-1 flex items-baseline gap-2">
                <span className="mgo-label text-sm">Rank</span>
                <span
                  className={cn(
                    'text-lg',
                    character.rank === 0 ? 'text-muted-foreground' : 'text-white',
                  )}
                >
                  {characterTitle(character.rank)}
                </span>
              </span>
            </span>
          </Field>

          <Field label="Clan">
            {character.clan === null ? (
              <span className="self-center text-2xl text-muted-foreground">No clan</span>
            ) : (
              <ClanIdentity clan={character.clan} />
            )}
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-px border-t border-border/60 bg-border/50 lg:grid-cols-4">
          <Field label="Grade">
            <span className="font-display text-3xl font-bold leading-none text-mgo-orange">{grade}</span>
            {next === null ? null : (
              <span className="ml-2 font-label text-sm text-muted-foreground">
                {formatNumber(next.minimum - character.experience)} GP to {next.name}
              </span>
            )}
          </Field>
          <Field label="Level">
            <span className="text-2xl text-white">{formatNumber(level)}</span>
            <span className="ml-1 text-base text-muted-foreground">/ {formatNumber(MaximumLevel)}</span>
          </Field>
          <Field label="Total reward">
            <span className="text-2xl tabular-nums text-white">{formatNumber(character.totalRewards)}</span>
          </Field>
          <Field label="Time">
            <span className="text-2xl tabular-nums text-white">{playTime(total?.seconds ?? 0)}</span>
          </Field>
        </div>

        <div className="border-t border-border/60 bg-[#111819] px-5 py-3">
          <div
            role="meter"
            aria-valuenow={level}
            aria-valuemin={0}
            aria-valuemax={MaximumLevel}
            aria-valuetext={`Level ${level} of ${MaximumLevel}`}
            aria-label="Level progress"
            className="h-2 w-full bg-black/50"
          >
            <div
              className="h-full bg-gradient-to-r from-mgo-orange-deep to-mgo-orange"
              style={{ width: `${Math.round(ratio * 100)}%` }}
            />
          </div>
          {atCeiling ? (
            <p className="mt-1 font-label text-sm text-muted-foreground">Highest level reached</p>
          ) : null}
        </div>

        <div className="border-t border-border/60 bg-[#111819] px-5 py-4">
          <p className="mgo-label text-sm">Comment</p>
          <p className="mt-1 text-2xl text-white">
            {character.comment.trim() === '' ? '—' : character.comment}
          </p>
          <p className="mt-3 font-label text-sm text-muted-foreground">
            Last seen {formatDate(character.lastSeenAt)}
          </p>
        </div>

        {/* The band is the editor's own, given this page's padding: the same control
            the character's card carries, drawn at the width of a panel. */}
        <CharacterAddressSection
          characterId={character.id}
          address={character.publicAddress ?? null}
          className="border-border/60 bg-[#111819] px-5 py-4"
        />
      </section>

      <section className="mgo-panel px-4 py-5 sm:px-6">
        {stats.length === 0 ? (
          <p className="text-lg text-muted-foreground">No rounds have been recorded yet.</p>
        ) : (
          <StatsPager lines={stats} />
        )}
      </section>

      <section className="space-y-3">
        <h2 className="mgo-label text-base">Recent rounds</h2>
        {recentRounds.length === 0 ? (
          <p className="text-lg text-muted-foreground">No finished rounds yet.</p>
        ) : (
          <ol className="flex flex-col gap-1">
            {recentRounds.map((round) => (
              <li
                key={round.id}
                className={cn(
                  'flex flex-wrap items-center gap-x-5 gap-y-1 border-l-4 px-4 py-2',
                  round.won ? 'border-mgo-orange mgo-strip-total' : 'border-mgo-steel/50 mgo-strip',
                )}
              >
                <span className="flex w-20 items-center gap-1.5 font-label text-sm uppercase tracking-[0.12em]">
                  {round.won ? (
                    <>
                      <Trophy className="size-4 text-mgo-orange" aria-hidden="true" /> Win
                    </>
                  ) : (
                    'Loss'
                  )}
                </span>
                <span className="min-w-40 flex-1 text-lg text-white">{ruleName(round.rule)}</span>
                <span className="font-label text-base tabular-nums text-foreground/90">
                  {formatNumber(round.kills)}K · {formatNumber(round.deaths)}D · {formatNumber(round.score)} pts
                </span>
                <span className="flex items-center gap-1.5 font-label text-sm text-muted-foreground">
                  <Clock3 className="size-3.5" aria-hidden="true" />
                  {playTime(round.seconds)}
                </span>
                <span className="w-full font-label text-sm text-muted-foreground sm:w-auto">
                  {formatDate(round.createdAt)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <Link href="/dashboard/characters" className="mgo-label inline-block text-sm hover:text-white">
        ◂ All characters
      </Link>
    </div>
  );
}

/**
 * The clan a character belongs to: its emblem, and its name over the emblem.
 *
 * The emblem is the clan's own drawing, the one the directory and the clan's record
 * put on screen, so a character who is in a clan is identified the same way here as
 * the clan is. It is fetched from the clan's endpoint, which is why the character's
 * read carries the clan's id and not only its name.
 *
 * The row is a link to the clan's record — a reader looking at a character's clan is
 * one click from its roster — and plain text when the answer has no id to link to.
 */
function ClanIdentity({ clan }: { clan: ClanSummary }) {
  const label = <span className="min-w-0 truncate">{clan.name}</span>;

  if (clan.id === undefined) {
    return (
      <span className="flex min-w-0 items-center gap-3 self-center text-2xl text-white">{label}</span>
    );
  }

  return (
    <Link
      href={`/dashboard/clans/${clan.id}`}
      className="flex min-w-0 items-center gap-3 self-center text-2xl text-white transition-colors hover:text-mgo-orange"
    >
      <ClanEmblem
        clanId={clan.id}
        name={clan.name}
        hasEmblem={clan.hasEmblem === true}
        size="size-12"
      />
      {label}
    </Link>
  );
}

/**
 * One cell of the character's record, over its stencilled label.
 *
 * The cell is a `div` rather than a `p` because one of them holds a block: the clan's
 * emblem is a square of its own, and a block inside a paragraph is closed out of it by
 * the HTML parser, which is a row that renders in one order on the server and another
 * in the browser.
 */
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="bg-[#111819] px-5 py-3">
      <p className="mgo-label text-sm">{label}</p>
      <div className="mt-0.5 flex items-baseline">{children}</div>
    </div>
  );
}
