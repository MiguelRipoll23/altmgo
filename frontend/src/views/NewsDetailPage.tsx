'use client';

import { useParams } from 'next/navigation';
import { LoadingBlock, SectionHeading } from '../components/DataDisplay';
import { NewsPanel, type NewsItem } from '../components/NewsPanel';
import { StatusMessage } from '../components/StatusMessage';
import { useApiResource } from '../components/useApiResource';

/** One news item, as the login screen shows it. */

/**
 * One news item, on its own page.
 *
 * The list is an index and a news item is a paragraph written for the login
 * screen, so opening one used to push the paragraph under a table rather than
 * give it a page. This is that page: it has an address of its own, so the item
 * can be linked to, reloaded, and opened in a second window beside the list — the
 * same reasons every other page of the dashboard has one.
 *
 * It reads the player's list, which is open to any signed-in account, so there is
 * one read and one page: a second read of the same rows for staff would be a
 * second implementation of the same question.
 *
 * The item is drawn in its card whether or not it has arrived, so the page is the
 * same page while it is being read rather than a heading followed by a sentence in
 * the place the card will be.
 */
export function NewsDetailPage() {
  const { identifier } = useParams<{ identifier: string }>();
  const { data, error, loading } = useApiResource<{ news: NewsItem }>(`/api/news/${identifier}`);

  const item = data?.news ?? null;

  return (
    <div className="space-y-6">
      <SectionHeading title="News" />

      {error === null ? null : <StatusMessage kind="error">{error}</StatusMessage>}

      {item === null ? (
        loading ? (
          <LoadingBlock centered />
        ) : error === null ? (
          <p className="text-base text-muted-foreground">That news item could not be read.</p>
        ) : null
      ) : (
        <NewsPanel item={item} position={1} total={1} showPosition={false} />
      )}
    </div>
  );
}
