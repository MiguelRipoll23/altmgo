import { SlotCount } from './livePlayersService.js';

/** Links are numbered from here; `0xff` groups the players who are down. */
const FirstLink = 0x18;
const LastLink = 0x3f;
const ListEnd = 0xfe;

/** Which players are linked through SOP: groups of slots, each headed by its link's number. */
export function readSopLinks(body: Buffer): Map<number, number> {
  const links = new Map<number, number>();
  let offset = 0;

  while (offset < body.length && body[offset] !== ListEnd) {
    const link = body.readUInt8(offset++);

    for (; offset < body.length && body[offset] !== ListEnd; offset++) {
      const slot = body.readUInt8(offset);

      if (link >= FirstLink && link <= LastLink && slot < SlotCount) {
        links.set(slot, link);
      }
    }

    offset++;
  }

  return links;
}
