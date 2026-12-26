'use client';

import { Settings2 } from 'lucide-react';
import Link from 'next/link';
import type { DedicatedServerList } from '../views/GameSettingsPage';
import { buttonVariants } from './ui/buttonVariants';
import { useApiResource } from './useApiResource';

/**
 * The way into a dedicated game's settings. It is shown only when the game server lists
 * the game's host as a server of its own, which is whose settings can be changed.
 */
export function EditSettingsLink({ gameIdentifier, hostName }: { gameIdentifier: number; hostName: string | null }) {
  const { data } = useApiResource<DedicatedServerList>(hostName === null ? null : '/api/gameplay-servers');

  if (hostName === null || !data?.servers.some((server) => server.characterName === hostName)) {
    return null;
  }

  return (
    <Link href={`/dashboard/games/${gameIdentifier}/settings`} className={buttonVariants({ variant: 'outline' })}>
      <Settings2 aria-hidden="true" />
      Edit settings
    </Link>
  );
}
