'use client';

import { useParams } from 'next/navigation';
import { ClanEmblem } from '../components/ClanEmblem';
import { RankEmblem } from '../components/RankEmblem';
import {
  DataTable,
  LoadingBlock,
  Panel,
  SectionHeading,
  formatDate,
  formatNumber,
} from '../components/DataDisplay';
import { StatusMessage } from '../components/StatusMessage';
import { useApiResource } from '../components/useApiResource';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { characterTitle } from '../lib/game';
import type { Clan, ClanMember, ClanProfile } from './ClansPage';

/**
 * One clan: its record and its roster.
 *
 * It is a page rather than a panel that appeared at the foot of the directory, for
 * the same reason the news and mail details are pages: a clan is something a player
 * sends to somebody, and an address that opens the directory with a clan expanded
 * under it is an address that cannot be pasted anywhere. It was also a page that
 * read badly: a clan opened below a directory the reader was still scrolling
 * through, on a page that got longer every time one was opened, so the record a
 * reader had asked for arrived underneath everything they did not.
 *
 * The list it came from keeps the filters it was filtered by out of the address, and
 * that is deliberate: a clan's address should be the clan. A reader who filters to
 * the open clans, opens one and shares the link gets a link to the clan rather than
 * to one reader's view of the directory.
 *
 * Nothing here writes, and that is not an oversight. A name, a comment and a
 * notice are things a leader types in the client, and a roster, a leader and a
 * pending application are rows the game owns — promoting somebody, expelling a
 * member and accepting an application all move rows the client is the only thing
 * that should be moving. A dashboard that could do them would be a second place to
 * keep them correct, and a worse one, because such a write would satisfy the
 * foreign keys while breaking rules nothing checks. The server is what runs the
 * clan; this page shows what it has.
 */
export function ClanDetailPage() {
  const { identifier } = useParams<{ identifier: string }>();
  const detail = useApiResource<ClanProfile>(`/api/clans/${identifier}`);

  const { data, error, loading } = detail;
  const clan = data?.clan ?? null;

  return (
    <div className="space-y-6">
      <SectionHeading title={clan?.name ?? 'Clan'} />

      {error === null ? null : <StatusMessage kind="error">{error}</StatusMessage>}

      <Panel>
        {clan === null ? (
          loading ? (
            <LoadingBlock />
          ) : error === null ? (
            <p className="text-base text-muted-foreground">That clan could not be read.</p>
          ) : null
        ) : (
          /* The emblem stands beside the clan's own figures rather than in a band of
             its own above them. On the directory card it is a full-width band because
             the card is mostly the emblem; here the record is mostly figures, and a
             square the width of the panel would push the roster a long way down the
             page for a 32px drawing. It is the same emblem, drawn by the same
             component, at the size this page has room for. */
          <div className="flex items-start gap-4">
            <ClanEmblem clanId={clan.id} name={clan.name} hasEmblem={clan.hasEmblem} size="size-24" />

            <div className="min-w-0 flex-1">
              <ClanFacts clan={clan} />
            </div>
          </div>
        )}
      </Panel>

      {data === null ? null : (
        <Panel title="Roster, by rank">
          <DataTable
            rows={[...data.members].sort((left, right) => left.rank - right.rank)}
            rowKey={(row) => row.characterId}
            empty="This clan has no members."
            columns={[
              {
                // Each member is drawn with the emblem of the animal rank they wear,
                // as mgo2pc.com draws its rosters: the picture is the rank a player
                // recognises at a glance, and a row of names alone asks a reader to
                // know every member to see who is who. The animal's name sits under
                // the character's own, because the emblem is a drawing at 32px and
                // an animal is a word before it is a picture.
                header: 'Character',
                cell: (row: ClanMember) => (
                  <span className="flex items-center gap-3">
                    <RankEmblem rank={row.characterRank ?? 0} className="size-8" />
                    <span className="flex min-w-0 flex-col">
                      <span className="flex items-center gap-2">
                        <span className="font-medium text-foreground">{row.name}</span>
                        {row.isLeader ? <Badge>leader</Badge> : null}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {characterTitle(row.characterRank ?? 0)}
                      </span>
                    </span>
                  </span>
                ),
              },
              {
                header: 'Rank',
                cell: (row: ClanMember) => row.rank,
                className: 'text-right tabular-nums',
              },
            ]}
          />
        </Panel>
      )}
    </div>
  );
}

/**
 * The figures of one clan, above its roster.
 *
 * The notice is given a band of its own rather than a column, because it is the one
 * field on this page written by a player for other players and the only one that
 * runs to more than a few words. It is shown even when it is empty rather than
 * hidden, so a clan with no notice reads as having none rather than as having no
 * field at all.
 *
 * Grade points are here because the directory already prints them: a reader who
 * sorts the list by grade points and opens the clan that came top should find the
 * same total on its page, and a record that answered every figure about the clan
 * except the one the list had just ordered it by would send them back to the list to
 * check it. It is absent from a backend that predates this, and reads as a dash
 * rather than as a clan with none.
 */
function ClanFacts({ clan }: { clan: Clan }) {
  return (
    <div className="space-y-4">
      <dl className="grid gap-4 sm:grid-cols-2">
        <Detail label="Leader" value={clan.leaderName} />
        <Detail label="Members" value={formatNumber(clan.memberCount)} />
        <Detail
          label="Grade points"
          value={clan.gradePoints === undefined ? null : formatNumber(clan.gradePoints)}
        />
        <Detail label="Taking applications" value={clan.open ? 'Yes' : 'No'} />
        <Detail label="Notice published" value={formatDate(clan.noticeAt)} />
      </dl>

      <div>
        <p className="text-base uppercase tracking-widest text-muted-foreground">Notice</p>
        <p className="mt-1 text-base text-foreground/90">
          {clan.notice.trim().length === 0 ? 'This clan has published no notice.' : clan.notice}
        </p>
      </div>

      {clan.comment.trim().length === 0 ? null : (
        <div>
          <p className="text-base uppercase tracking-widest text-muted-foreground">Comment</p>
          <p className="mt-1 text-base text-foreground/90">{clan.comment}</p>
        </div>
      )}
    </div>
  );
}

/** One labelled figure of a clan. */
function Detail({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="text-base uppercase tracking-widest text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-base text-foreground/90">{value ?? '—'}</dd>
    </div>
  );
}
