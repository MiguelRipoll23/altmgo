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
 * The teal bar the game writes the player's name into at the top right of every
 * screen. It is also the account's menu: the one thing it offers is signing out.
 */
export function AccountMenu({ accountName }: { accountName: string | null }) {
  const router = useRouter();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="mgo-name-bar flex h-8 w-full min-w-0 cursor-pointer items-center justify-end gap-3 pl-4 text-left text-base transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={accountName === null ? 'My Account' : `My Account, ${accountName}`}
      >
        <span className="truncate">{accountName ?? 'Signed in'}</span>
        <span className="mgo-barcode h-6 w-14 shrink-0" aria-hidden="true" />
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
