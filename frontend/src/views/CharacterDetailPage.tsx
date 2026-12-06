import { Clock3, Trophy } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { formatDate, formatNumber } from '../components/DataDisplay';
import { StatusMessage } from '../components/StatusMessage';
import { StatsPager, type StatLine } from '../components/profile/StatsPager';
import { RankEmblem } from '../components/RankEmblem';
import {
  MaximumLevel,
  characterGrade,
  characterLevelProgress,
  characterTitle,
  nextGrade,
} from '../lib/game';
import { ruleName } from '../lib/gameModes';
import { cn } from '../lib/utils';

/** One of the caller's own characters, as this page reads it. */
export type OwnedCharacter = {
  id: number;
  name: string;
  rank: number;
  experience: number;
  totalRewards: number;
  comment: string;
  lastSeenAt: string | null;
  clan: { name: string; rank: number } | null;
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
        <p className="mgo-label text-sm">Characters</p>
        <h1 className="mgo-title mt-1 text-3xl sm:text-4xl">Personal Stats</h1>
      </div>

      <section className="mgo-panel">
        <div className="grid gap-px bg-border/50 sm:grid-cols-[2fr_1fr]">
          <Field label="Name">
            <RankEmblem rank={character.rank} className="size-16" />
            <span className="ml-3 flex min-w-0 flex-col self-center">
              <span className="text-3xl font-semibold text-white sm:text-4xl">{character.name}</span>
              <span className="mt-1 flex items-baseline gap-2">
                <span className="mgo-label text-sm">Rank</span>
                <span className="text-lg text-white">{characterTitle(character.rank)}</span>
              </span>
            </span>
          </Field>
          <Field label="Clan">
            <span className="text-2xl text-white">{character.clan?.name ?? '—'}</span>
            {character.clan === null ? null : (
              <span className="ml-2 font-label text-sm text-muted-foreground">
                rank {formatNumber(character.clan.rank)}
              </span>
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

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="bg-[#111819] px-5 py-3">
      <p className="mgo-label text-sm">{label}</p>
      <p className="mt-0.5 flex items-baseline">{children}</p>
    </div>
  );
}
