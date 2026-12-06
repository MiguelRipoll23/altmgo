import { rankEmblem } from '../lib/game';
import { cn } from '../lib/utils';

/**
 * A character's animal rank, drawn as its emblem.
 *
 * The pictures are the ones mgo2pc.com publishes, kept in `public/ranks` and named
 * by the rank number, because that site is where players read a rank: an emblem
 * redrawn here would be a second drawing of the same animal and a reader moving
 * between the two pages would see the rank change shape.
 *
 * A rank the site publishes no artwork for draws nothing rather than a placeholder.
 * It stands where the worn title's word used to, under the character's name, and the
 * animal is the title: a missing one leaves a shorter line, not a gap where a face
 * should be.
 */
export function RankEmblem({ rank, className }: { rank: number; className?: string }) {
  const source = rankEmblem(rank);

  if (source === null) {
    return null;
  }

  return (
    <img
      src={source}
      alt=""
      width={128}
      height={128}
      aria-hidden="true"
      className={cn('block shrink-0 object-contain', className)}
    />
  );
}
