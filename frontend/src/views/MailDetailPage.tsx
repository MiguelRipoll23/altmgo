'use client';

import { ArrowLeft, Mail } from 'lucide-react';
import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import { Panel, SectionHeading, formatDate } from '../components/DataDisplay';
import { StatusMessage } from '../components/StatusMessage';
import { useApiResource } from '../components/useApiResource';
import { Badge } from '../components/ui/badge';
import { buttonVariants } from '../components/ui/buttonVariants';

/** One message, as an inbox or a sent list shows it. */
type MailMessage = {
  id: number;
  subject: string;
  body: string;
  senderName: string;
  /** The character that wrote it, on a letter from the game masters' mailbox. */
  senderCharacterName?: string | null;
  recipientName?: string;
  sentAt: string;
  /** Whether the recipient has opened it. Carried by the inbox read only. */
  isRead?: boolean;
  /** Whether the account received it rather than sent it. The inbox read only. */
  received?: boolean;
};

/**
 * One message, on its own page.
 *
 * The inbox and the outbox are two lists of the same messages, so this is one
 * page reached from either. Which list the reader came from is read off the
 * address rather than carried in a query or a piece of state, because the address
 * is the thing they shared: `/mail/outbox/12` says both what the letter is and
 * where it belongs, and the way back from it is the list it names.
 *
 * It is a page rather than an expansion under the list for the reason the news
 * detail page is: a link to a letter is a thing people paste to each other, and a
 * pasted link has to open the letter and not a list it once sat in.
 *
 * The letter is drawn in its card whether or not it has arrived, so the page is the
 * same page while it is being read.
 */
export function MailDetailPage() {
  const { identifier } = useParams<{ identifier: string }>();
  const pathname = usePathname();
  const { data, error, loading } = useApiResource<{ mail: MailMessage }>(`/api/mail/${identifier}`);

  const message = data?.mail ?? null;

  const box = pathname.startsWith('/dashboard/mail/outbox') ? 'outbox' : 'inbox';
  const boxLabel = box === 'outbox' ? 'Outbox' : 'Inbox';
  const listHref = `/dashboard/mail/${box}`;

  /** The signature a letter carries, or the character behind it when it has one. */
  const from = message === null ? null : (message.senderCharacterName ?? message.senderName);

  return (
    <div className="space-y-6">
      <div>
        {/* The way back to the list at the top of the page, where a reader who
            opened the wrong letter is already looking. It is a link and not a
            button, because it goes to another page: the middle click, the address
            it copies and the status bar all have to work. */}
        <Link
          href={listHref}
          className="mgo-cut-small inline-flex items-center gap-1.5 px-3 py-1.5 -ml-3 font-label text-sm uppercase tracking-[0.14em] text-mgo-teal transition-colors hover:bg-primary/25 hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          {boxLabel}
        </Link>

        <SectionHeading title={message?.subject ?? 'Mail'} kicker="Mail" className="mb-0 mt-2" />
      </div>

      {error === null ? null : <StatusMessage kind="error">{error}</StatusMessage>}

      {/* The letter is drawn in a card whether or not it has arrived, so the page is
          the same page while it is being read: the reading sits inside the card the
          message will be drawn in rather than replacing the card with a sentence
          somewhere else on the page. */}
      <Panel>
        {message === null ? (
          loading ? (
            <LetterSkeleton />
          ) : error === null ? (
            <p className="text-base text-muted-foreground">That message could not be read.</p>
          ) : null
        ) : (
          <article>
            {/* Who it is from and who it is to are two answers to two questions, so
                they are two lines rather than one sentence separated by middots. The
                reader checking a letter is usually checking one of the two, and the
                one they are looking for is at the head of its own line instead of
                somewhere in the middle of a sentence.

                The stamp sits opposite them on the same band rather than at the foot
                of the page: when a letter was sent is a fact about the letter, and it
                is read at the same moment as who sent it. The letter's body then
                reads as what it is, a paragraph written by one person to another,
                with nothing left below it to scroll past. */}
            <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 pb-4">
              <div className="flex min-w-0 items-start gap-3">
                {/* The writer's initial, cut square in the site's own palette. It
                    is not a portrait — there is no picture of a character to fetch —
                    it is the letter's own mark, so two letters from the same person
                    are recognisable as a pair at a glance. */}
                <span
                  aria-hidden="true"
                  className="flex size-11 shrink-0 items-center justify-center border border-mgo-teal/40 bg-mgo-teal/10 font-display text-xl font-extrabold uppercase text-mgo-teal"
                >
                  {from?.trim().charAt(0) || '?'}
                </span>

                <div className="min-w-0">
                  <p className="mgo-label text-xs">From</p>
                  <p className="truncate text-lg font-semibold leading-tight text-white">
                    {/* A letter in the game masters' mailbox carries the name of the
                        character that wrote it as well as the signature the writer
                        chose, and the character is the one a manager is answering:
                        two players may have signed themselves the same name. */}
                    {from}
                  </p>

                  {message.recipientName === undefined ? null : (
                    <p className="mt-1 truncate text-sm text-muted-foreground">
                      to <span className="text-foreground/80">{message.recipientName}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-1">
                <p className="mgo-label text-xs">Sent</p>
                <time
                  dateTime={message.sentAt}
                  className="font-label text-sm tabular-nums text-foreground/90"
                >
                  {formatDate(message.sentAt)}
                </time>

                {message.received && message.isRead === false ? <Badge>new</Badge> : null}
              </div>
            </header>

            {/* The measure is capped so a letter does not run the width of a desktop
                window: a line long enough to lose the start of it is a line read
                twice, and the letter is the one thing on this page that is prose. */}
            <p className="mt-5 max-w-prose whitespace-pre-wrap text-base leading-relaxed text-foreground/90">
              {message.body}
            </p>

            {/* The same way back at the foot of the letter, because a long one leaves
                the header's link above the reader and the sidebar's own is on the
                other side of the screen. */}
            <footer className="mt-6 flex flex-wrap items-center gap-3 border-t border-border/70 pt-4">
              <Link href={listHref} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                <ArrowLeft aria-hidden="true" />
                Back to {boxLabel.toLowerCase()}
              </Link>

              <span className="ml-auto flex items-center gap-1.5 font-label text-xs uppercase tracking-[0.14em] text-muted-foreground">
                <Mail className="size-3.5" aria-hidden="true" />
                {boxLabel}
              </span>
            </footer>
          </article>
        )}
      </Panel>
    </div>
  );
}

/**
 * The letter while it is being read.
 *
 * The blocks are the weight and the shape of the header and the paragraph they
 * stand in for, so the card does not change height around the reader when the
 * message lands — and the body lines are drawn at the measure the paragraph will
 * be set at, for the same reason.
 */
function LetterSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Reading the letter…</span>

      <div aria-hidden="true" className="animate-pulse">
        <div className="flex items-start gap-3 border-b border-border/70 pb-4">
          <div className="size-11 shrink-0 bg-white/[0.06]" />

          <div className="flex-1 space-y-2">
            <div className="h-2.5 w-16 bg-white/[0.04]" />
            <div className="h-5 w-40 bg-white/[0.06]" />
            <div className="h-3 w-28 bg-white/[0.04]" />
          </div>

          <div className="space-y-2">
            <div className="ml-auto h-2.5 w-12 bg-white/[0.04]" />
            <div className="h-3 w-32 bg-white/[0.04]" />
          </div>
        </div>

        <div className="mt-5 max-w-prose space-y-2.5">
          <div className="h-3.5 w-full bg-white/[0.04]" />
          <div className="h-3.5 w-11/12 bg-white/[0.04]" />
          <div className="h-3.5 w-full bg-white/[0.04]" />
          <div className="h-3.5 w-3/4 bg-white/[0.04]" />
        </div>
      </div>
    </div>
  );
}
