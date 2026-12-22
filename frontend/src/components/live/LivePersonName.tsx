import { personColor } from '../../lib/live/liveColors';
import type { LiveGame, LivePerson } from '../../lib/live/liveGameTypes';

/** Somebody named in a line of text, in the colour of the side they were on. */
export function LivePersonName({ person, game }: { person: LivePerson; game: LiveGame }) {
  return <span style={{ color: personColor(person, game) }}>{person.name ?? 'Unknown'}</span>;
}
