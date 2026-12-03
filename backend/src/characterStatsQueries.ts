import { database } from './database.js';

/** The figures of the in-game Personal Stats screen, for one rule or for all of them. */
export type CharacterStatLine = {
  /** Rule the line is about, or `null` for the total over every rule. */
  rule: number | null;
  rounds: number;
  wins: number;
  score: number;
  seconds: number;
  kills: { headshot: number; lockOn: number; all: number };
  deaths: { headshot: number; lockOn: number; all: number };
  stuns: { headshot: number; lockOn: number; all: number };
  stunsReceived: { headshot: number; lockOn: number; all: number };
  bestStreak: number;
};

/** One round a character played, newest first. */
export type CharacterRecentRound = {
  id: number;
  gameId: number;
  rule: number;
  won: boolean;
  kills: number;
  deaths: number;
  score: number;
  seconds: number;
  createdAt: Date;
};

type StatRow = {
  rule: number | null;
  rounds: number;
  wins: number;
  score: number;
  seconds: number;
  kills: number;
  deaths: number;
  stuns: number;
  stuns_received: number;
  headshot_kills: number;
  headshot_deaths: number;
  headshot_stuns: number;
  headshot_stuns_received: number;
  lock_kills: number;
  lock_deaths: number;
  lock_stuns: number;
  lock_stuns_received: number;
  best_streak: number;
};

/**
 * A character's round reports summed the way the client's Personal Stats screen
 * sums them: a total line, then one line per rule the character has played.
 *
 * Aborted rounds are left out, because the client does not count a round it
 * never finished. The grouping set gives the total and the per-rule lines in one
 * read, so the total is always the sum of the lines beside it.
 */
export async function readCharacterStats(characterIdentifier: number): Promise<CharacterStatLine[]> {
  const rows = (await database()`
    select
      report.rule,
      count(*)::int as rounds,
      coalesce(sum(report.wins), 0)::int as wins,
      coalesce(sum(report.score), 0)::int as score,
      coalesce(sum(report.seconds), 0)::int as seconds,
      coalesce(sum(report.kills), 0)::int as kills,
      coalesce(sum(report.deaths), 0)::int as deaths,
      coalesce(sum(report.stuns), 0)::int as stuns,
      coalesce(sum(report.stuns_received), 0)::int as stuns_received,
      coalesce(sum(report.headshot_kills), 0)::int as headshot_kills,
      coalesce(sum(report.headshot_deaths), 0)::int as headshot_deaths,
      coalesce(sum(report.headshot_stuns), 0)::int as headshot_stuns,
      coalesce(sum(report.headshot_stuns_received), 0)::int as headshot_stuns_received,
      coalesce(sum(report.lock_kills), 0)::int as lock_kills,
      coalesce(sum(report.lock_deaths), 0)::int as lock_deaths,
      coalesce(sum(report.lock_stuns), 0)::int as lock_stuns,
      coalesce(sum(report.lock_stuns_received), 0)::int as lock_stuns_received,
      coalesce(max(report.consecutive_kills), 0)::int as best_streak
    from round_reports report
    where report.target_character_id = ${characterIdentifier}
      and not report.aborted
    group by grouping sets ((report.rule), ())
    order by report.rule nulls first
  `) as StatRow[];

  const lines = rows.map(describeLine);

  // A character with no rounds still has a total line, of zeroes, so the page
  // draws the same table for a new character as for a veteran.
  return lines.some((line) => line.rule === null) ? lines : [emptyLine(), ...lines];
}

/** The character's most recent finished rounds. */
export async function readRecentRounds(
  characterIdentifier: number,
  limit = 10,
): Promise<CharacterRecentRound[]> {
  const rows = (await database()`
    select report.id, report.game_id, report.rule, report.wins, report.kills, report.deaths,
           report.score, report.seconds, report.created_at
    from round_reports report
    where report.target_character_id = ${characterIdentifier}
      and not report.aborted
    order by report.created_at desc, report.id desc
    limit ${limit}
  `) as {
    id: number;
    game_id: number;
    rule: number;
    wins: number;
    kills: number;
    deaths: number;
    score: number;
    seconds: number;
    created_at: Date;
  }[];

  return rows.map((row) => ({
    id: row.id,
    gameId: row.game_id,
    rule: row.rule,
    won: row.wins > 0,
    kills: row.kills,
    deaths: row.deaths,
    score: row.score,
    seconds: row.seconds,
    createdAt: row.created_at,
  }));
}

function describeLine(row: StatRow): CharacterStatLine {
  return {
    rule: row.rule,
    rounds: row.rounds,
    wins: row.wins,
    score: row.score,
    seconds: row.seconds,
    kills: { headshot: row.headshot_kills, lockOn: row.lock_kills, all: row.kills },
    deaths: { headshot: row.headshot_deaths, lockOn: row.lock_deaths, all: row.deaths },
    stuns: { headshot: row.headshot_stuns, lockOn: row.lock_stuns, all: row.stuns },
    stunsReceived: {
      headshot: row.headshot_stuns_received,
      lockOn: row.lock_stuns_received,
      all: row.stuns_received,
    },
    bestStreak: row.best_streak,
  };
}

function emptyLine(): CharacterStatLine {
  const zero = { headshot: 0, lockOn: 0, all: 0 };

  return {
    rule: null,
    rounds: 0,
    wins: 0,
    score: 0,
    seconds: 0,
    kills: zero,
    deaths: zero,
    stuns: zero,
    stunsReceived: zero,
    bestStreak: 0,
  };
}
