'use client';

import { ChevronRight, Mail, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { cn } from '../lib/utils';
import { Panel, SectionHeading, formatNumber } from './DataDisplay';
import { PageTabs } from './PageTabs';
import { StatusMessage } from './StatusMessage';
import { useApiResource } from './useApiResource';
import { Badge } from './ui/badge';
import { Button } from './ui/button';

/** Which side of a delivery a mailbox lists. */
export type MailboxName = 'inbox' | 'outbox';

/** One message in the caller's own mail, on either side of the delivery. */
type AccountMessage = {
  id: number;
  subject: string;
  body: string;
  senderName: string;
  recipientName: string;
  sentAt: string;
  isRead: boolean;
  received: boolean;
};

/** What each mailbox is called, and what it says when it is empty. */
const mailboxes: Record<
  MailboxName,
  { title: string; kicker: string; empty: string; emptyUnread: string }
> = {
  inbox: {
    title: 'Inbox',
    kicker: 'Mail',
    empty: 'Your inbox is empty.',
    emptyUnread: 'None of it is unread.',
  },
  outbox: {
    title: 'Outbox',
    kicker: 'Mail',
    empty: 'None of your characters has sent any mail.',
    emptyUnread: 'None of it is unread.',
  },
};

/**
 * When a letter was sent, stamped as the client stamps it in its own mail
 * window: month, day and year, then the hour and the minute.
 *
 * The seconds are left off where the news channel keeps them. A list of letters
 * is ordered by when they arrived and a reader is looking for one they half
 * remember, so the minute is the resolution that tells two of them apart; three
 * more digits in every row buy nothing and take width the subject needs.
 */
function mailStamp(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const pad = (part: number) => String(part).padStart(2, '0');

  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * One window of one mailbox.
 *
 * A mail row is a single message with a read and a deleted flag at each end, so
 * the two mailboxes are two views of one table rather than two tables. A message
 * deleted on one side is out of that side's list and in the other's, which is
 * what the flags are for — and it is why there is no third list holding both: a
 * union of these two is the same rows a second time, in a different order the
 * reader did not ask for.
 *
 * The list is a list of letters and not a table of them. A table gives every
 * field the same weight and a fixed column of its own, which is right for a board
 * of figures and wrong for a mailbox: what a reader is doing here is scanning a
 * column of subjects for one they recognise, and every column beside that subject
 * is width the sentence they are looking for has to share. So the subject is the
 * row, the two names sit under it as the line that says who it is between, and
 * the stamp is set apart at the end of the row where the eye runs down it. The
 * whole row is the link, which is also what makes it readable on a phone: a
 * subject is a target of a few words, while the row around it is the size of a
 * fingertip.
 *
 * Unread is carried by the row rather than by a word in it, because an inbox is
 * the one list where what has not been read yet is the whole point, and a badge
 * alone makes the reader find the badge. An unread letter takes the orange spine
 * and tint every selected thing on this site takes and sets its subject in white;
 * a read one is the quiet strip beside it. The count above the list says how many
 * are waiting, and the inbox can be narrowed to just those — a filter, not a
 * write: nothing here marks a letter read, because reading is the client's to
 * record.
 *
 * A subject links to `/mail/<box>/<id>` rather than to `/mail/<id>` with the box
 * carried alongside. The two mailboxes are separate pages, and a reader who
 * opens a letter from the outbox should be able to share that address and land on
 * the letter, with the mailbox they were reading named in it rather than left in a
 * piece of state the link would have to guess.
 */
export function Mailbox({ mailbox }: { mailbox: MailboxName }) {
  const { data, error, loading, reload } = useApiResource<{ mail: AccountMessage[] }>(
    `/api/mail?box=${mailbox}`,
  );
  const [unreadOnly, setUnreadOnly] = useState(false);

  const copy = mailboxes[mailbox];
  const messages = data?.mail ?? [];
  const unreadCount = messages.filter((message) => message.received && !message.isRead).length;

  const visible = unreadOnly
    ? messages.filter((message) => message.received && !message.isRead)
    : messages;

  return (
    <div className="space-y-6">
      <SectionHeading title={copy.title} kicker={copy.kicker} />

      {error === null ? null : <StatusMessage kind="error">{error}</StatusMessage>}

      {/* The two boxes are pages of their own and keep their own addresses, so the
          way between them is a pair of links rather than a state this list holds:
          the address a reader is at says which mailbox they are reading. */}
      <PageTabs
        label="Mailbox"
        tabs={[
          { to: '/dashboard/mail/inbox', label: 'Inbox' },
          { to: '/dashboard/mail/outbox', label: 'Outbox' },
        ]}
      />

      <Panel>
        <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-3">
          <p className="text-base text-muted-foreground tabular-nums">
            {loading && data === null ? (
              'Reading the mailbox…'
            ) : (
              <>
                {formatNumber(visible.length)}{' '}
                {visible.length === 1 ? 'message' : 'messages'}
                {mailbox === 'inbox' && unreadCount > 0 ? (
                  <span className="text-mgo-orange"> · {formatNumber(unreadCount)} unread</span>
                ) : null}
              </>
            )}
          </p>

          <div className="ml-auto flex items-center gap-2">
            {mailbox === 'outbox' || unreadCount === 0 ? null : (
              <Button
                size="sm"
                variant={unreadOnly ? 'default' : 'outline'}
                aria-pressed={unreadOnly}
                onClick={() => setUnreadOnly((value) => !value)}
              >
                Unread
                <span className="tabular-nums">{formatNumber(unreadCount)}</span>
              </Button>
            )}

            <Button variant="outline" size="sm" onClick={reload} disabled={loading}>
              <RefreshCw className={cn(loading && 'animate-spin')} aria-hidden="true" />
              Refresh
            </Button>
          </div>
        </div>

        {messages.length === 0 ? (
          loading || data === null ? (
            <MailRowsSkeleton />
          ) : (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <Mail className="size-8 text-muted-foreground/50" aria-hidden="true" />
              <p className="text-base text-muted-foreground">{copy.empty}</p>
            </div>
          )
        ) : visible.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <Mail className="size-8 text-muted-foreground/50" aria-hidden="true" />
            <p className="text-base text-muted-foreground">{copy.emptyUnread}</p>
          </div>
        ) : (
          <>
            {/* The rows that are on screen are the last ones that were true, so a
                reload says it is reading underneath them rather than blanking the
                list and putting the reader back at the top of it. */}
            <ul className="divide-y divide-border/60 border border-border/60">
              {visible.map((message) => (
                <MailRow key={message.id} message={message} mailbox={mailbox} />
              ))}
            </ul>

            {loading ? (
              <p role="status" className="mt-3 text-sm text-muted-foreground">
                Reading the mailbox…
              </p>
            ) : null}
          </>
        )}
      </Panel>
    </div>
  );
}

/** One letter of the list: its subject, who it is between, and when. */
function MailRow({ message, mailbox }: { message: AccountMessage; mailbox: MailboxName }) {
  const unread = message.received && !message.isRead;

  return (
    <li>
      <Link
        href={`/dashboard/mail/${mailbox}/${message.id}`}
        className={cn(
          'group relative flex items-center gap-3 py-3 pl-4 pr-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:pl-5',
          unread ? 'bg-mgo-orange/[0.07] hover:bg-mgo-orange/[0.13]' : 'mgo-strip hover:bg-white/[0.06]',
        )}
      >
        {/* The unread mark is the orange spine the selected option of the menu
            wears, drawn inside the row rather than in a column of its own: a
            column for a mark that most rows do not carry is a column of gaps. */}
        <span
          aria-hidden="true"
          className={cn('absolute inset-y-0 left-0 w-1', unread ? 'bg-mgo-orange' : 'bg-transparent')}
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3
              className={cn(
                'truncate text-base leading-snug',
                unread ? 'font-semibold text-white' : 'font-medium text-foreground/85',
              )}
            >
              {message.subject}
            </h3>

            {unread ? <Badge className="shrink-0">new</Badge> : null}
          </div>

          <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
            <span className="truncate text-foreground/70">{message.senderName}</span>
            <ChevronRight className="size-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{message.recipientName}</span>
          </p>
        </div>

        <div className="flex shrink-0 self-stretch flex-col items-end justify-between">
          <time
            dateTime={message.sentAt}
            className="pl-1 font-label text-xs tabular-nums tracking-[0.08em] text-muted-foreground"
          >
            {mailStamp(message.sentAt)}
          </time>

          <ChevronRight
            className="size-4 text-muted-foreground/40 transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
            aria-hidden="true"
          />
        </div>
      </Link>
    </li>
  );
}

/**
 * The list while it is being read.
 *
 * The blocks are the height and the shape of the rows they stand in for, so the
 * page does not reflow under the reader when the letters arrive: a line of text
 * saying "loading" above a list that then replaces it moves everything on the page
 * down by the height of that line at the moment the reader starts reading.
 */
function MailRowsSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Reading the mailbox…</span>

      <ul aria-hidden="true" className="divide-y divide-border/60 border border-border/60">
        {Array.from({ length: 4 }, (_, index) => (
          <li key={index} className="flex items-center gap-3 py-3 pl-4 pr-3 sm:pl-5">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-4 w-2/3 animate-pulse bg-white/[0.06]" />
              <div className="h-3 w-1/3 animate-pulse bg-white/[0.04]" />
            </div>
            <div className="h-3 w-24 animate-pulse bg-white/[0.04]" />
          </li>
        ))}
      </ul>
    </div>
  );
}
