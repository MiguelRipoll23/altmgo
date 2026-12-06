'use client';

import { LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { clearSessionToken } from '../session';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';

/**
 * The player's card at the foot of the menu: their initial on a lit disc, the
 * account it belongs to, and the menu that offers to sign out of it.
 */
export function AccountMenu({ accountName }: { accountName: string | null }) {
  const router = useRouter();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="mgo-player-card w-full min-w-0 cursor-pointer px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={accountName === null ? 'My Account' : `My Account, ${accountName}`}
      >
        <span className="min-w-0 block">
          <span className="mgo-label block text-[0.6rem] leading-none">Signed in</span>
          <span className="mt-1 block truncate font-display text-sm font-semibold uppercase tracking-[0.08em] text-white">
            {accountName ?? 'Guest'}
          </span>
        </span>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="mgo-label truncate text-sm">
          {accountName ?? 'Signed in'}
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onSelect={() => {
            clearSessionToken();
            router.replace('/');
            router.refresh();
          }}
        >
          <LogOut />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
