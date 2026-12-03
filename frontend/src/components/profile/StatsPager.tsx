'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { ruleName } from '../../lib/gameModes';
import { cn } from '../../lib/utils';
import { formatNumber } from '../DataDisplay';

type Split = { headshot: number; lockOn: number; all: number };

/** One line of the Personal Stats screen: the total, or one rule. */
export type StatLine = {
  rule: number | null;
  rounds: number;
  wins: number;
  score: number;
  seconds: number;
  kills: Split;
  deaths: Split;
  stuns: Split;
  stunsReceived: Split;
  bestStreak: number;
};

const Columns: { key: 'kills' | 'deaths' | 'stuns' | 'stunsReceived'; label: string }[] = [
  { key: 'kills', label: 'Kills' },
  { key: 'deaths', label: 'Deaths' },
  { key: 'stuns', label: 'Stuns' },
  { key: 'stunsReceived', label: 'Stuns received' },
];

const Rows: { key: 'headshot' | 'lockOn' | 'other' | 'all'; label: string }[] = [
  { key: 'headshot', label: 'Head shot' },
  { key: 'lockOn', label: 'Lock on' },
  { key: 'other', label: 'Other' },
  { key: 'all', label: 'All' },
];

function cell(split: Split, row: (typeof Rows)[number]['key']): number {
  return row === 'other' ? Math.max(0, split.all - split.headshot - split.lockOn) : split[row];
}

function title(line: StatLine): string {
  return line.rule === null ? 'Total' : ruleName(line.rule);
}

/**
 * The battle record, paged by rule as the game pages it with L1 and R1: the
 * numbered strip across the top, the rule's name between two arrows, then
 * ROUNDS, WINS and SCORE over the kills, deaths and stuns table.
 *
 * "Other" is what is left of each total once head shots and lock-ons are taken
 * out of it, which is how the game's own table adds up to its ALL row.
 */
export function StatsPager({ lines }: { lines: StatLine[] }) {
  const [index, setIndex] = useState(0);
  const line = lines[index] ?? lines[0];

  if (line === undefined) {
    return null;
  }

  const step = (by: number) => setIndex((current) => (current + by + lines.length) % lines.length);
  const ratio = line.deaths.all === 0 ? line.kills.all : line.kills.all / line.deaths.all;

  return (
    <section aria-label="Battle record" className="space-y-4">
      <div className="flex flex-wrap gap-1" role="tablist" aria-label="Rule">
        {lines.map((entry, position) => (
          <button
            key={entry.rule ?? 'total'}
            type="button"
            role="tab"
            aria-selected={position === index}
            title={title(entry)}
            onClick={() => setIndex(position)}
            className={cn(
              'mgo-cut-small min-w-11 cursor-pointer px-2 py-1 font-label text-sm tabular-nums transition',
              position === index
                ? 'bg-mgo-teal text-black'
                : 'bg-white/[0.06] text-muted-foreground hover:bg-white/15 hover:text-white',
            )}
          >
            {String(position + 1).padStart(2, '0')}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => step(-1)}
          className="mgo-cut-small flex cursor-pointer items-center gap-1 bg-white/10 px-3 py-1.5 font-display text-base font-bold text-white hover:bg-primary"
          aria-label="Previous rule"
        >
          <span className="text-sm">L1</span>
          <ChevronLeft className="size-5 text-mgo-alert" aria-hidden="true" />
        </button>
        <h3 className="min-w-0 truncate text-center text-2xl font-semibold text-white sm:text-3xl">
          {title(line)}
        </h3>
        <button
          type="button"
          onClick={() => step(1)}
          className="mgo-cut-small flex cursor-pointer items-center gap-1 bg-white/10 px-3 py-1.5 font-display text-base font-bold text-white hover:bg-primary"
          aria-label="Next rule"
        >
          <ChevronRight className="size-5 text-mgo-alert" aria-hidden="true" />
          <span className="text-sm">R1</span>
        </button>
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-2 border-b border-mgo-orange/60 pb-3 sm:grid-cols-4">
        <Figure label="Rounds" value={formatNumber(line.rounds)} />
        <Figure label="Wins" value={formatNumber(line.wins)} />
        <Figure label="Score" value={formatNumber(line.score)} />
        <Figure label="K/D" value={ratio.toFixed(2)} />
      </dl>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[34rem] border-separate border-spacing-y-1 text-left">
          <thead>
            <tr>
              <th scope="col" className="w-1/5" />
              {Columns.map((column) => (
                <th key={column.key} scope="col" className="mgo-label px-3 pb-1 text-sm font-normal">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Rows.map((row) => (
              <tr key={row.key} className={row.key === 'all' ? 'mgo-strip-total' : 'mgo-strip'}>
                <th scope="row" className="mgo-label px-3 py-2 text-sm font-normal">
                  {row.label}
                </th>
                {Columns.map((column) => (
                  <td key={column.key} className="px-3 py-2 text-2xl tabular-nums text-white">
                    {formatNumber(cell(line[column.key], row.key))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="flex items-center justify-between gap-4 px-3 text-lg">
        <span className="text-foreground/90">Best kill streak</span>
        <span className="tabular-nums text-white">{formatNumber(line.bestStreak)}</span>
      </p>
    </section>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-3">
      <dt className="mgo-label text-sm">{label}</dt>
      <dd className="text-2xl tabular-nums text-white">{value}</dd>
    </div>
  );
}
