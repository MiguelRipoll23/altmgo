'use client';

import type { ReactNode } from 'react';
import { DashboardShell } from './DashboardShell';
import { useApiResource } from './useApiResource';
import type { SidebarSection } from './SidebarNav';

/**
 * The options of the dashboard's menu, in the order a session runs: who is on,
 * who the reader plays as, what the server has said to them, who they play with
 * and where, the two event ladders, and where they stand on the boards.
 *
 * Each carries the line the frame's foot reads out while it is selected, as the
 * game describes the option under its cursor.
 */
const sections: SidebarSection[] = [
  {
    path: '/dashboard',
    label: 'Overview',
    description: 'See who is connected, which lobby each player is in, and the address your games publish.',
  },
  {
    path: '/dashboard/characters',
    label: 'Characters',
    description: 'Check your characters: grade, level, rewards and the battle record of every rule.',
  },
  {
    path: '/dashboard/news',
    label: 'News',
    description: 'Read the announcements the server shows on the way into the lobby.',
  },
  {
    path: '/dashboard/mail',
    label: 'Mail',
    description: 'Read the mail your characters have received and sent in game.',
    children: [
      { path: '/dashboard/mail/inbox', label: 'Inbox' },
      { path: '/dashboard/mail/outbox', label: 'Outbox' },
    ],
  },
  {
    path: '/dashboard/clans',
    label: 'Clans',
    description: 'Browse the clans of the server, their emblems and their members.',
  },
  {
    path: '/dashboard/games',
    label: 'Games',
    description: 'Select a game that is up right now to see its rules, its map rotation and both teams.',
  },
  {
    path: '/dashboard/survival',
    label: 'Survival',
    description: 'See the teams on Survival: who is playing whom, who is waiting and who has a place free.',
  },
  {
    path: '/dashboard/tournament',
    label: 'Tournament',
    description: 'Follow the tournament: the teams entered, their games, the bracket and the fixtures.',
  },
  {
    path: '/dashboard/rankings',
    label: 'Rankings',
    description: 'See where players and clans stand on the server boards.',
    children: [
      { path: '/dashboard/rankings/players', label: 'Players' },
      { path: '/dashboard/rankings/clans', label: 'Clans' },
    ],
  },
];

/** The option only staff are shown. The backend refuses its routes to everybody else. */
const adminSection: SidebarSection = {
  path: '/dashboard/admin',
  label: 'Admin',
  description: 'Change the settings that apply to the whole game.',
  children: [{ path: '/dashboard/admin/global-settings', label: 'Global settings' }],
};

/** The player dashboard: the lobby menu down the left, the page beside it. */
export function DashboardLayout({ children }: { children: ReactNode }) {
  const { data } = useApiResource<{ account: { id: number; displayName: string; staff?: boolean } }>('/api/account');

  return (
    <DashboardShell sections={data?.account.staff === true ? [...sections, adminSection] : sections} accountName={data?.account.displayName ?? null}>
      {children}
    </DashboardShell>
  );
}
