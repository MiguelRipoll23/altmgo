'use client';

import { ArrowUpDown, Funnel, RefreshCw, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ClanCard } from '../components/ClanCard';
import { LoadingBlock, SectionHeading, formatNumber } from '../components/DataDisplay';
import { StatusMessage } from '../components/StatusMessage';
import { useApiResource } from '../components/useApiResource';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { cn } from '../lib/utils';

/**
 * One clan as the directory lists it.
 *
 * Exported rather than kept here because the clan's own page reads the same row out
 * of a different query: the directory and the record are two reads of one clan, and
 * the fields below are the fields both of them answer for.
 */
export type Clan = {
  id: number;
  name: string;
  comment: string;
  notice: string;
  noticeAt: string | null;
  /** Whether the clan is taking applications. */
  open: boolean;
  leaderName: string | null;
  memberCount: number;
  applicationCount: number;
  createdAt: string | null;
  /** Members connected now; the directory sends it, the clan's record does not. */
  onlineCount?: number;
  /**
   * Experience of the clan's active members added up. The directory and the clan's
   * own record both send it, as the same sum, so the card and the page agree.
   */
  gradePoints?: number;
  /** Whether the clan has drawn an emblem the server can serve as a picture. */
  hasEmblem: boolean;
};

/** One member of a clan. */
export type ClanMember = {
  characterId: number;
  name: string;
  /** The member's position in the clan, not the animal rank they wear. */
  rank: number;
  /**
   * The animal rank the character wears, which the roster draws as its emblem.
   *
   * Absent from an older backend, which sent only the clan position. The roster
   * reads a missing one as having no rank rather than as an error: a row drawn
   * without its emblem is the same row minus a picture.
   */
  characterRank?: number;
  isLeader: boolean;
};

/** One character waiting to be let into a clan. */
export type ClanApplication = {
  id: number;
  characterId: number;
  characterName: string;
  appliedAt: string;
};

/** A clan in full: its record, its roster and the applications waiting on it. */
export type ClanProfile = { clan: Clan; members: ClanMember[]; applications: ClanApplication[] };

/** The orderings the backend accepts, kept in step with the query it runs. */
const sorts = [
  { value: 'name', label: 'Name' },
  { value: 'members', label: 'Roster size' },
  { value: 'online', label: 'Online now' },
  { value: 'gradePoints', label: 'Grade points' },
  { value: 'recent', label: 'Newest' },
] as const;

/** Which side of the applications the list is looking at, as quick toggles. */
const statuses = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Recruiting' },
  { value: 'closed', label: 'Closed' },
] as const;

/** The smallest rosters the filter offers to hide. */
const minimumMembers = [
  { value: '0', label: 'Any size' },
  { value: '2', label: '2 or more' },
  { value: '5', label: '5 or more' },
  { value: '10', label: '10 or more' },
] as const;

/** How often the directory reads itself again while the page is open and shown. */
const RefreshSeconds = 60;

/**
 * Every clan on the server, as a directory of cards.
 *
 * The figures across the top sum the clans the filters let through. The name and
 * the applications status are asked of the server; the rest of the filters narrow
 * the answer here, since the list is small and they are facts it already carries.
 */
export function ClansPage({ basePath = '/dashboard' }: { basePath?: string }) {
  const [term, setTerm] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [sort, setSort] = useState<string>('name');
  const [status, setStatus] = useState<string>('all');
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [withApplicants, setWithApplicants] = useState(false);
  const [withNotice, setWithNotice] = useState(false);
  const [minimum, setMinimum] = useState('0');
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const list = useApiResource<{ clans: Clan[] }>(
    `/api/clans?term=${encodeURIComponent(submitted)}&sort=${sort}&status=${status}`,
  );
  const { reload } = list;

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        reload();
      }
    }, RefreshSeconds * 1000);

    return () => window.clearInterval(timer);
  }, [reload]);

  useEffect(() => {
    if (list.data !== null && !list.loading) {
      setUpdatedAt(new Date());
    }
  }, [list.data, list.loading]);

  const clans = useMemo(
    () =>
      (list.data?.clans ?? []).filter(
        (clan) =>
          (!onlineOnly || (clan.onlineCount ?? 0) > 0) &&
          (!withApplicants || clan.applicationCount > 0) &&
          (!withNotice || clan.notice.trim() !== '') &&
          clan.memberCount >= Number(minimum),
      ),
    [list.data, onlineOnly, withApplicants, withNotice, minimum],
  );

  const totals = useMemo(
    () => ({
      members: clans.reduce((sum, clan) => sum + clan.memberCount, 0),
      online: clans.reduce((sum, clan) => sum + (clan.onlineCount ?? 0), 0),
      recruiting: clans.filter((clan) => clan.open).length,
    }),
    [clans],
  );

  const dialogFilters =
    (onlineOnly ? 1 : 0) + (withApplicants ? 1 : 0) + (withNotice ? 1 : 0) + (minimum !== '0' ? 1 : 0);
  const anyFilter = dialogFilters > 0 || submitted !== '' || status !== 'all';

  function clearFilters() {
    setTerm('');
    setSubmitted('');
    setStatus('all');
    setOnlineOnly(false);
    setWithApplicants(false);
    setWithNotice(false);
    setMinimum('0');
  }

  return (
    <div className="space-y-5">
      <SectionHeading title="Clans" />

      {list.error === null ? null : <StatusMessage kind="error">{list.error}</StatusMessage>}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Figure label="Clans">{formatNumber(clans.length)}</Figure>
        <Figure label="Members">{formatNumber(totals.members)}</Figure>
        <Figure label="Online now" accent>
          {formatNumber(totals.online)}
        </Figure>
        <Figure label="Recruiting">{formatNumber(totals.recruiting)}</Figure>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <form
          className="relative min-w-52 flex-1 sm:max-w-xs"
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(term.trim());
          }}
        >
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={term}
            onChange={(event) => {
              setTerm(event.target.value);
              if (event.target.value === '') {
                setSubmitted('');
              }
            }}
            placeholder="Search clans, press Enter"
            aria-label="Search clans"
            className="pl-9"
          />
        </form>

        <div className="flex" role="group" aria-label="Applications">
          {statuses.map((option) => (
            <Button
              key={option.value}
              variant={status === option.value ? 'default' : 'outline'}
              onClick={() => setStatus(option.value)}
              aria-pressed={status === option.value}
            >
              {option.label}
            </Button>
          ))}
        </div>

        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline">
              <Funnel aria-hidden="true" />
              Filters
              {dialogFilters === 0 ? null : (
                <Badge variant="secondary" className="ml-1">
                  {formatNumber(dialogFilters)}
                </Badge>
              )}
            </Button>
          </DialogTrigger>

          <DialogContent>
            <DialogHeader>
              <DialogTitle>Filters</DialogTitle>
              <DialogDescription>Narrow the clans by who is in them and what they show.</DialogDescription>
            </DialogHeader>

            <div className="flex flex-col gap-3">
              <Toggle checked={onlineOnly} onChange={setOnlineOnly}>
                Members online now
              </Toggle>
              <Toggle checked={withApplicants} onChange={setWithApplicants}>
                Has pending applicants
              </Toggle>
              <Toggle checked={withNotice} onChange={setWithNotice}>
                Has posted a notice
              </Toggle>

              <div className="flex items-center gap-2">
                <span className="w-24 shrink-0 text-base text-muted-foreground">Roster</span>
                <Select value={minimum} onValueChange={setMinimum}>
                  <SelectTrigger className="w-full" aria-label="Roster size">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {minimumMembers.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button variant="ghost" onClick={clearFilters} disabled={!anyFilter}>
                Clear filters
              </Button>
              <DialogClose asChild>
                <Button>Done</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger aria-label="Order by" className="w-auto justify-start">
            <ArrowUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span>Order by</span>
            <SelectValue className="flex-1 text-left" />
          </SelectTrigger>
          <SelectContent>
            {sorts.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button variant="outline" onClick={list.reload} disabled={list.loading}>
          <RefreshCw className={cn(list.loading && 'animate-spin')} aria-hidden="true" />
          Refresh
        </Button>

        {anyFilter ? (
          <Button variant="ghost" onClick={clearFilters}>
            <X aria-hidden="true" />
            Clear
          </Button>
        ) : null}

        <p className="ml-auto font-label text-xs uppercase tracking-[0.14em] text-muted-foreground tabular-nums">
          {updatedAt === null ? null : `Updated ${updatedAt.toLocaleTimeString()} · auto every ${RefreshSeconds}s`}
        </p>
      </div>

      {clans.length === 0 ? (
        list.error !== null ? null : list.loading || list.data === null ? (
          <LoadingBlock centered label="Searching…" />
        ) : (
          <p className="text-base text-muted-foreground">No clan matched those filters.</p>
        )
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {clans.map((clan) => (
            <li key={clan.id} className="min-w-0">
              <ClanCard clan={clan} basePath={basePath} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** One of the directory's totals, stencilled over its figure. */
function Figure({ label, accent = false, children }: { label: string; accent?: boolean; children: ReactNode }) {
  return (
    <div className="mgo-panel px-3 py-2">
      <p className="mgo-label text-[11px]">{label}</p>
      <p className={cn('font-display text-2xl font-extrabold tabular-nums', accent ? 'text-success' : 'text-white')}>
        {children}
      </p>
    </div>
  );
}

/** A checkbox row of the filters dialog. */
function Toggle({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-base">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-4 accent-[var(--color-mgo-orange)]"
      />
      {children}
    </label>
  );
}
