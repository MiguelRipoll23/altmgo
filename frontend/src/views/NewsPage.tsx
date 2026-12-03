'use client';

import { LoadingBlock, SectionHeading } from '../components/DataDisplay';
import { NewsPanel, NewsReadMore, type NewsItem } from '../components/NewsPanel';
import { StatusMessage } from '../components/StatusMessage';
import { useApiResource } from '../components/useApiResource';

/**
 * The news the server has published, newest first.
 *
 * The page is read-only and open to any signed-in account, because it shows the same
 * rows the client draws on the login screen and there is nothing here a player could
 * do with it that they cannot do in game. It is a copy of what the client already
 * says, so a row here cannot disagree with the client's own view of it.
 *
 * It is a blog rather than a table because a news item is prose, not a row. A
 * table of titles says what has been said and when, which is what somebody
 * skimming wants and what somebody actually reading does not: the second they
 * arrive at the one they care about, they should be able to tell it from the
 * others without opening all of them. So each entry carries its own opening, its
 * own date, and its own "important" mark, and the whole entry is the link — one
 * click reads the item in full, on a page of its own that can be shared and
 * reloaded.
 *
 * `basePath` is which frame is drawing the list, because the two keep their own
 * copy of every read section and the detail page is a route rather than a piece
 * of state: the entry has to lead back to the list the reader was looking at.
 */
export function NewsPage({ basePath = '/dashboard' }: { basePath?: string }) {
  const { data, error, loading } = useApiResource<{ news: NewsItem[] }>('/api/news');

  return (
    <div className="space-y-6">
      <SectionHeading title="News" />

      {error === null ? null : <StatusMessage kind="error">{error}</StatusMessage>}

      {loading ? (
        <LoadingBlock centered />
      ) : (data?.news ?? []).length === 0 ? (
        <p className="text-base text-muted-foreground">No news has been published.</p>
      ) : (
        <div className="space-y-5">
          {(data?.news ?? []).map((item, index, all) => (
            <NewsPanel
              key={item.id}
              item={item}
              position={index + 1}
              total={all.length}
              href={`${basePath}/news/${item.id}`}
              clamp
              footer={<NewsReadMore />}
            />
          ))}
        </div>
      )}
    </div>
  );
}

