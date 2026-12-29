'use client';

import { ArrowUpDown, Funnel, RefreshCw, Search, X } from 'lucide-react';
import { useState } from 'react';
import {
  ChoiceKeys,
  ChoiceLabels,
  NoFilters,
  OrderOptions,
  countedOptions,
  type ChoiceKey,
  type GameFilters,
} from '../../lib/gameFilters';
import { cn } from '../../lib/utils';
import { formatNumber } from '../DataDisplay';
import type { Game } from '../GameCard';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

/** The dropdown value for no choice, since a Radix item cannot hold an empty one. */
const AnyValue = 'any';

/** Keeps a lobby that happens to be called `any` apart from no choice at all. */
const ValuePrefix = 'value:';

/**
 * The controls over the games list: the search, the order, a refresh, and one dropdown per
 * filter. The dropdowns act on the list below as they change, so what a choice did is
 * visible at once; on a phone they fold behind a button that counts the ones in use.
 */
export function GameFilterBar({
  games,
  lobbies,
  filters,
  shown,
  loading,
  onChange,
  onRefresh,
}: {
  games: Game[];
  lobbies: string[];
  filters: GameFilters;
  /** How many games pass the filters. */
  shown: number;
  loading: boolean;
  onChange: (filters: GameFilters) => void;
  onRefresh: () => void;
}) {
  const [open, setOpen] = useState(false);
  const chosen = ChoiceKeys.filter((key) => filters[key] !== '').length;
  const narrowed = chosen > 0 || filters.search.trim() !== '';

  return (
    <section aria-label="Filter the games" className="mgo-panel space-y-3 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 basis-[calc(100%-2.75rem)] sm:basis-0">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={filters.search}
            onChange={(event) => onChange({ ...filters, search: event.target.value })}
            placeholder="Search by game or host"
            aria-label="Search by game or host"
            className="h-9 px-9 text-base"
          />
          {filters.search === '' ? null : (
            <button
              type="button"
              onClick={() => onChange({ ...filters, search: '' })}
              aria-label="Clear the search"
              className="absolute right-0 top-0 flex size-9 cursor-pointer items-center justify-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <Button
          variant="outline"
          size="icon"
          onClick={onRefresh}
          disabled={loading}
          aria-label="Refresh the games"
          title="Refresh"
        >
          <RefreshCw className={cn(loading && 'animate-spin')} aria-hidden="true" />
        </Button>

        <Button
          variant="outline"
          className="sm:hidden"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="game-filters"
        >
          <Funnel aria-hidden="true" />
          Filters
          {chosen === 0 ? null : <Badge>{formatNumber(chosen)}</Badge>}
        </Button>

        <Select value={filters.order} onValueChange={(order) => onChange({ ...filters, order })}>
          <SelectTrigger aria-label="Order by" className="min-w-0 flex-1 text-left sm:w-48 sm:flex-none [&>span]:flex-1">
            <ArrowUpDown className="hidden size-4 shrink-0 text-muted-foreground sm:block" aria-hidden="true" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {OrderOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div
        id="game-filters"
        className={cn('grid-cols-2 gap-2 sm:flex sm:flex-wrap', open ? 'grid' : 'hidden')}
      >
        {ChoiceKeys.map((key) => (
          <ChoiceSelect
            key={key}
            choice={key}
            value={filters[key]}
            options={countedOptions(key, games, lobbies, filters)}
            onChange={(value) => onChange({ ...filters, [key]: value })}
          />
        ))}
      </div>

      <div className="flex min-h-8 items-center gap-3">
        <p className="text-base text-muted-foreground tabular-nums" role="status">
          {narrowed
            ? `${formatNumber(shown)} of ${formatNumber(games.length)} games`
            : `${formatNumber(games.length)} ${games.length === 1 ? 'game' : 'games'}`}
        </p>
        {narrowed ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onChange({ ...NoFilters, order: filters.order })}
          >
            <X aria-hidden="true" />
            Clear filters
          </Button>
        ) : null}
      </div>
    </section>
  );
}

/** One filter: its own name until something is picked, then the pick, lit in orange. */
function ChoiceSelect({
  choice,
  value,
  options,
  onChange,
}: {
  choice: ChoiceKey;
  value: string;
  options: { value: string; label: string; count: number }[];
  onChange: (value: string) => void;
}) {
  const label = ChoiceLabels[choice];
  const selected = options.find((option) => option.value === value);

  return (
    <Select
      value={value === '' ? AnyValue : ValuePrefix + value}
      onValueChange={(next) => onChange(next === AnyValue ? '' : next.slice(ValuePrefix.length))}
    >
      <SelectTrigger
        aria-label={`${label}: ${selected?.label ?? 'any'}`}
        className={cn(
          'min-w-0 sm:w-auto sm:max-w-60',
          selected !== undefined && 'border-mgo-orange/65 bg-mgo-orange/15 font-semibold',
        )}
      >
        <SelectValue>{selected?.label ?? label}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={AnyValue}>Any {label.toLowerCase()}</SelectItem>
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={ValuePrefix + option.value}
            className={cn(option.count === 0 && 'text-muted-foreground')}
          >
            {option.label} <span className="tabular-nums opacity-70">({formatNumber(option.count)})</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
