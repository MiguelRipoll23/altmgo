'use client';

import { Eye, Settings2 } from 'lucide-react';
import Link from 'next/link';
import type { DedicatedServerList } from '../views/GameSettingsPage';
import { buttonVariants } from './ui/buttonVariants';
import { useApiResource } from './useApiResource';

/**
 * The ways into a dedicated game: watching it live and changing its settings. They are
 * shown only when the game server lists the game's host as a server of its own, which is
 * what can be watched and whose settings can be changed.
 */
export function DedicatedGameLinks({ gameIdentifier, hostName }: { gameIdentifier: number; hostName: string | null }) {
  const { data } = useApiResource<DedicatedServerList>(hostName === null ? null : '/api/gameplay-servers');

  if (hostName === null || !data?.servers.some((server) => server.characterName === hostName)) {
    return null;
  }

  return (
    <div className="flex gap-2">
      <Link href={`/dashboard/games/${gameIdentifier}/live`} className={buttonVariants({ variant: 'outline' })}>
        <Eye aria-hidden="true" />
        View
      </Link>
      <Link href={`/dashboard/games/${gameIdentifier}/settings`} className={buttonVariants({ variant: 'outline' })}>
        <Settings2 aria-hidden="true" />
        Edit settings
      </Link>
    </div>
  );
}
