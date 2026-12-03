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
 * A news item drawn as the lobby's Online News window: a slim slate header with
 * the item's place in the list, the channel's name and its stamp, then the title
 * in orange and the body in light text.
 *
 * `href` makes the whole panel a link (the overview and the list); without it the
 * panel is the item itself (the item's own page). `clamp` cuts the body to a few
 * lines for a preview. `showPosition` set to false leaves out the `n / total`
 * counter, for a preview that only ever shows the latest item.
 */
export function NewsPanel({
  item,
  position,
  total,
  href,
  clamp = false,
  showPosition = true,
  footer,
}: {
  item: NewsItem;
  position: number;
  total: number;
  href?: string;
  clamp?: boolean;
  showPosition?: boolean;
  footer?: ReactNode;
}) {
  const content = (
    <>
      <header className="flex items-center gap-3 bg-[#5d7b80] px-3 py-1 text-white">
        {showPosition ? (
          <span className="shrink-0 bg-[#86a9ad] px-2 font-display text-sm font-extrabold tabular-nums text-[#0d1416]">
            {position} / {total}
          </span>
        ) : null}
        <span className="truncate font-display text-xs font-extrabold uppercase tracking-[0.12em] text-white/90">
          Online News
        </span>
        <span className="ml-auto flex shrink-0 items-center gap-2">
          {item.important ? (
            <span className="font-display text-sm font-extrabold text-mgo-orange" aria-label="Important">
              !!!
            </span>
          ) : null}
          <time dateTime={item.publishedAt} className="font-display text-sm font-bold tabular-nums tracking-wider">
            {newsStamp(item.publishedAt)}
          </time>
        </span>
      </header>

      <div className="bg-[#2c3537] px-4 py-3">
        <h2 className="text-xl font-semibold leading-tight text-mgo-orange sm:text-2xl">{item.title}</h2>
        <p
          className={cn(
            'mt-1.5 whitespace-pre-wrap text-base leading-relaxed text-[#e8eeee]',
            clamp && 'line-clamp-3',
          )}
        >
          {item.body}
        </p>
        {footer === undefined ? null : <div className="mt-2">{footer}</div>}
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
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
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
