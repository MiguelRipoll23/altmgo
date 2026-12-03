import { ChevronRight, Crown, Megaphone } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Clan } from '../views/ClansPage';
import { cn } from '../lib/utils';
import { ClanEmblem } from './ClanEmblem';
import { formatDay, formatNumber } from './DataDisplay';

/**
 * One clan, drawn the way a game card is: its name on an orange-lit bar with
 * whether it is taking applications, then the emblem beside a stencilled grid of
 * its figures, its comment, and its latest notice under a rule of its own.
 *
 * The whole card is the link to the clan's own page.
 */
export function ClanCard({ clan, basePath }: { clan: Clan; basePath: string }) {
  const online = clan.onlineCount ?? 0;
  const comment = clan.comment.trim();
  const notice = clan.notice.trim();

  return (
    <Link
      href={`${basePath}/clans/${clan.id}`}
      className="group mgo-panel flex h-full flex-col overflow-hidden transition-colors hover:border-mgo-orange/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-center gap-2 bg-gradient-to-r from-mgo-orange-deep/80 to-mgo-orange-deep/20 px-3 py-1.5 transition-colors group-hover:from-mgo-orange/85 group-hover:to-mgo-orange-deep/40">
        <h2 className="min-w-0 flex-1 truncate text-lg font-bold text-white">{clan.name}</h2>
        <span
          className={cn(
            'shrink-0 bg-black/45 px-1.5 py-0.5 font-label text-[11px] uppercase tracking-[0.14em]',
            clan.open ? 'text-success' : 'text-white/60',
          )}
        >
          {clan.open ? 'Recruiting' : 'Closed'}
        </span>
        <ChevronRight
          className="size-4 shrink-0 text-white/70 transition group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      </div>

      <div className="flex flex-1 flex-col gap-2.5 px-3 py-2.5">
        <div className="flex gap-3">
          <ClanEmblem clanId={clan.id} name={clan.name} hasEmblem={clan.hasEmblem} size="size-16" />

          <dl className="grid min-w-0 flex-1 grid-cols-3 gap-x-3 gap-y-1.5">
            <Field label="Members">{formatNumber(clan.memberCount)}</Field>
            <Field label="Online">
              <span className="flex items-center gap-1.5">
                <span
                  className={cn('size-2 rounded-full', online > 0 ? 'bg-success' : 'bg-white/20')}
                  aria-hidden="true"
                />
                {formatNumber(online)}
              </span>
            </Field>
            <Field label="Applicants">{formatNumber(clan.applicationCount)}</Field>
            <Field label="Leader" wide>
              <span className="flex min-w-0 items-center gap-1">
                <Crown className="size-3.5 shrink-0 text-mgo-orange" aria-hidden="true" />
                <span className="truncate">{clan.leaderName ?? '—'}</span>
              </span>
            </Field>
          </dl>
        </div>

        <div className="min-w-0">
          <p className="mgo-label text-[11px]">Comment</p>
          <p className="line-clamp-2 text-base text-mgo-teal">
            {comment === '' ? <span className="text-muted-foreground">No comment</span> : comment}
          </p>
        </div>

        {notice === '' ? null : (
          <div className="mt-auto flex min-w-0 gap-2 border-t border-border/60 pt-2">
            <Megaphone className="mt-0.5 size-4 shrink-0 text-mgo-orange" aria-hidden="true" />
            <div className="min-w-0">
              <p className="mgo-label text-[11px]">
                Notice{clan.noticeAt === null ? '' : ` · ${formatDay(clan.noticeAt)}`}
              </p>
              <p className="line-clamp-2 text-sm text-foreground/85">{notice}</p>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 border-t border-border/60 bg-black/30 px-3 py-1">
        <span className="flex shrink-0 items-baseline gap-2">
          <span className="mgo-label text-[11px]">Founded</span>
          <span className="font-display text-sm font-bold text-white">
            {clan.createdAt === null ? '—' : formatDay(clan.createdAt)}
          </span>
        </span>
        <span className="ml-auto flex shrink-0 items-baseline gap-2">
          <span className="mgo-label text-[11px]">Grade points</span>
          <span className="font-display text-base font-bold tabular-nums text-white">
            {clan.gradePoints === undefined ? '—' : formatNumber(clan.gradePoints)}
          </span>
        </span>
      </div>
    </Link>
  );
}

/** A stencilled label over its value, as the game cards print them. */
function Field({ label, wide = false, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={cn('min-w-0', wide && 'col-span-3')}>
      <dt className="mgo-label text-[11px]">{label}</dt>
      <dd className="truncate font-display text-base font-bold leading-tight text-white">{children}</dd>
    </div>
  );
}
