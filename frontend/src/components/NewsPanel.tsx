import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '../lib/utils';

/** One news item as the API sends it. */
export type NewsItem = {
  id: number;
  title: string;
  body: string;
  important: boolean;
  publishedAt: string;
};

/** The stamp the news channel prints: `MM-DD-YYYY HH:MM:SS`, in the reader's time. */
export function newsStamp(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const pad = (part: number) => String(part).padStart(2, '0');

  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/**
 * A news item drawn as the lobby's Online News window: a slate header with the
 * channel's name, the item's place in the list and its stamp, then the title in
 * orange over a rule and the body in large light text, with an orange bar down the
 * right edge.
 *
 * `href` makes the whole panel a link (the overview and the list); without it the
 * panel is the item itself (the item's own page). `clamp` cuts the body to a few
 * lines for a preview.
 */
export function NewsPanel({
  item,
  position,
  total,
  href,
  clamp = false,
  footer,
}: {
  item: NewsItem;
  position: number;
  total: number;
  href?: string;
  clamp?: boolean;
  footer?: ReactNode;
}) {
  const content = (
    <>
      <header className="flex items-stretch bg-[#5d7b80] text-[#0d1416]">
        <div className="flex w-24 shrink-0 flex-col justify-between bg-[#86a9ad] px-3 py-1.5 sm:w-36">
          <span className="grid w-6 grid-cols-2 gap-0.5" aria-hidden="true">
            <span className="h-2 bg-white/85" />
            <span className="h-2 bg-white/85" />
            <span className="h-2 bg-white/85" />
            <span className="h-2 bg-white/40" />
          </span>
          <span className="text-center font-display text-lg font-extrabold tabular-nums">
            {position} / {total}
          </span>
        </div>
        <div className="w-1 shrink-0 bg-[#0d1416]/60" aria-hidden="true" />
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-1 px-3 py-1.5">
          <div className="flex items-center justify-between gap-3">
            <span className="truncate font-display text-sm font-extrabold uppercase tracking-[0.12em] text-white/90">
              Online News
            </span>
            <span className="hidden shrink-0 font-label text-[11px] uppercase tracking-[0.16em] text-white/80 sm:inline">
              AltMGO news channel
            </span>
          </div>
          <span className="flex items-center gap-2">
            {item.important ? (
              <span className="font-display text-lg font-extrabold text-mgo-orange" aria-label="Important">
                !!!
              </span>
            ) : null}
            <time
              dateTime={item.publishedAt}
              className="font-display text-base font-bold tabular-nums tracking-wider text-white sm:text-lg"
            >
              {newsStamp(item.publishedAt)}
            </time>
          </span>
        </div>
      </header>

      <div className="relative bg-[#2c3537] px-4 pb-4 pt-3 pr-8 sm:px-5 sm:pr-10">
        <h2 className="text-2xl font-semibold leading-tight text-mgo-orange sm:text-3xl">{item.title}</h2>
        <div className="mt-3 h-px bg-white/15" aria-hidden="true" />
        <p
          className={cn(
            'mt-3 whitespace-pre-wrap text-lg leading-relaxed text-[#e8eeee] sm:text-xl',
            clamp && 'line-clamp-4',
          )}
        >
          {item.body}
        </p>
        {footer === undefined ? null : <div className="mt-4">{footer}</div>}
        <span className="absolute bottom-4 right-3 top-4 w-1.5 bg-mgo-orange/25" aria-hidden="true">
          <span className="block h-2/3 bg-mgo-orange" />
        </span>
      </div>
    </>
  );

  const frame = 'block overflow-hidden border border-white/15 shadow-[0_12px_30px_rgba(0,0,0,0.35)]';

  return href === undefined ? (
    <article className={frame}>{content}</article>
  ) : (
    <Link
      href={href}
      className={cn(
        frame,
        'transition-colors hover:border-mgo-orange/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
      )}
    >
      {content}
    </Link>
  );
}

/** The "read on" line at the foot of a preview panel. */
export function NewsReadMore() {
  return (
    <span className="inline-flex items-center gap-1 font-label text-sm uppercase tracking-[0.14em] text-mgo-teal">
      Read the whole item
      <ChevronRight className="size-4" aria-hidden="true" />
    </span>
  );
}
