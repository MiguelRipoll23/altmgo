import type { MiddlewareHandler } from 'hono';
import type { AppBindings } from './authentication.js';
import { database } from './database.js';

/**
 * Whether an account is staff: a manager, who administers the server, or a moderator.
 * The names are the ones the game server grants in `account_roles`.
 */
export async function isStaff(accountIdentifier: number): Promise<boolean> {
  const rows = await database()`
    select 1
    from account_roles
    where account_id = ${accountIdentifier}
      and role in ('manager', 'moderator')
    limit 1
  `;

  return rows.length > 0;
}

/**
 * Rejects an account that is not staff. It goes after `requireAccount`, and reads the
 * row on every request, so a role that is taken away stops working at once rather than
 * when the session ends.
 */
export const requireStaff: MiddlewareHandler<AppBindings> = async (context, next) => {
  if (!(await isStaff(context.get('accountIdentifier')))) {
    return context.json({ error: 'Only administrators and moderators can open this page.' }, 403);
  }

  await next();
};
