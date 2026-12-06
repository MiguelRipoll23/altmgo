import { Hono } from 'hono';
import type { AppBindings } from '../authentication.js';
import { requireAccount } from '../authentication.js';
import { findCharacterForAccount, listCharactersForAccount, type OwnedCharacterRow } from '../characters.js';
import { readCharacterStats, readRecentRounds } from '../characterStatsQueries.js';

export const characterRoutes = new Hono<AppBindings>();

/**
 * The signed-in account's own characters, and one of them in full.
 *
 * They are under `/account` because that is what they are, and because the path
 * says so before anybody reads a line of the query: a bare `/api/characters` was
 * once the same address as a search over every account, and whichever of the two
 * was registered first was the one that answered.
 *
 * The figures sent back are the ones the game already stores — the rank and
 * experience the client derives its level and title from, the reward total its
 * card prints, and the address the game server last saw. The level itself is
 * derived where it is drawn rather than here, because that derivation is the
 * client's own and belongs next to the table it walks.
 */
characterRoutes.get('/account/characters', requireAccount, async (context) => {
  const characters = await listCharactersForAccount(context.get('accountIdentifier'));

  return context.json({
    account: {
      id: context.get('accountIdentifier'),
      displayName: context.get('accountName'),
    },
    characters: characters.map(describe),
  });
});

/** One of the caller's own characters, or nothing at all if it is not theirs. */
characterRoutes.get('/account/characters/:identifier', requireAccount, async (context) => {
  const identifier = Number(context.req.param('identifier'));

  if (!Number.isInteger(identifier) || identifier <= 0) {
    return context.json({ error: 'No such character.' }, 404);
  }

  const character = await findCharacterForAccount(context.get('accountIdentifier'), identifier);

  if (!character) {
    // The same answer as a character that does not exist, because a reader who
    // typed somebody else's identifier should not be able to tell the two apart.
    return context.json({ error: 'No such character.' }, 404);
  }

  return context.json({ character: describe(character) });
});

/**
 * One of the caller's own characters' Personal Stats: the total and one line per
 * rule, as the client's own stats screen sums them, and its latest rounds.
 */
characterRoutes.get('/account/characters/:identifier/stats', requireAccount, async (context) => {
  const identifier = Number(context.req.param('identifier'));

  if (!Number.isInteger(identifier) || identifier <= 0) {
    return context.json({ error: 'No such character.' }, 404);
  }

  const character = await findCharacterForAccount(context.get('accountIdentifier'), identifier);

  if (!character) {
    return context.json({ error: 'No such character.' }, 404);
  }

  const [lines, recentRounds] = await Promise.all([
    readCharacterStats(identifier),
    readRecentRounds(identifier),
  ]);

  return context.json({ stats: lines, recentRounds });
});

/**
 * One character as the pages read it.
 *
 * The address is `null` rather than a half-built string when either half is
 * missing: a connection row with a port and no address cannot be joined by
 * another player, and printing `1.2.3.4:` beside a missing address reads as an
 * address that can be pasted.
 */
function describe(character: OwnedCharacterRow) {
  return {
    id: character.id,
    name: character.name,
    rank: character.rank,
    experience: character.experience,
    totalRewards: character.total_rewards,
    comment: character.comment,
    lastSeenAt: character.last_seen_at,
    publicAddress:
      character.public_ip && character.public_port
        ? `${character.public_ip}:${character.public_port}`
        : null,
    // The name and the two things its emblem needs. A membership row also carries a
    // `rank`, but the game server never writes it — the column defaults to zero and
    // nothing in `mgo2-server` reads or sets it — so a character's clan rank is a
    // figure that is always zero and is left out rather than printed.
    clan:
      character.clan_id === null || character.clan_name === null
        ? null
        : {
            id: character.clan_id,
            name: character.clan_name,
            hasEmblem: character.clan_has_emblem === true,
          },
  };
}
