'use client';

import {
  Flag,
  Gamepad2,
  LayoutDashboard,
  Mail,
  Medal,
  Newspaper,
  Swords,
  Trophy,
  UserRound,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { DashboardShell } from './DashboardShell';
import type { SidebarSection } from './SidebarNav';

/**
 * The options of the dashboard's menu, in the order a session runs: who is on,
 * who the reader plays as, what the server has said to them, who they play with
 * and where, the two event ladders, and where they stand on the boards.
 *
 * Every option is a read of what the game server already holds; nothing here
 * writes. Each carries the line the frame's foot reads out while it is
 * selected, as the game describes the option under its cursor.
 */
const sections: SidebarSection[] = [
  {
    path: '/dashboard',
    label: 'Overview',
    icon: LayoutDashboard,
    description: 'See who is connected, which lobby each player is in, and the address your games publish.',
  },
  {
    path: '/dashboard/characters',
    label: 'Personal Data',
    icon: UserRound,
    description: 'Check your characters: grade, level, rewards and the battle record of every rule.',
  },
  {
    path: '/dashboard/news',
    label: 'News',
    icon: Newspaper,
    description: 'Read the announcements the server shows on the way into the lobby.',
  },
  {
    path: '/dashboard/mail',
    label: 'Mail',
    icon: Mail,
    description: 'Read the mail your characters have received and sent in game.',
    children: [
      { path: '/dashboard/mail/inbox', label: 'Inbox' },
      { path: '/dashboard/mail/outbox', label: 'Outbox' },
    ],
  },
  {
    path: '/dashboard/clans',
    label: 'Clans',
    icon: Flag,
    description: 'Browse the clans of the server, their emblems and their members.',
  },
  {
    path: '/dashboard/games',
    label: 'Join Game',
    icon: Gamepad2,
    description: 'Select a game that is up right now to see its rules, its map rotation and both teams.',
  },
  {
    path: '/dashboard/survival',
    label: 'Survival',
    icon: Swords,
    description: 'Follow the Survival events and the teams fighting through them under official rules.',
    children: [
      { path: '/dashboard/survival/events', label: 'Events' },
      { path: '/dashboard/survival/teams', label: 'Teams' },
    ],
  },
  {
    path: '/dashboard/tournament',
    label: 'Tournament',
    icon: Trophy,
    description: 'Follow the tournaments: who registered, the bracket and the fixtures.',
  },
  {
    path: '/dashboard/rankings',
    label: 'Rankings',
    icon: Medal,
    description: 'See where players and clans stand on the server boards.',
    children: [
      { path: '/dashboard/rankings/players', label: 'Players' },
      { path: '/dashboard/rankings/clans', label: 'Clans' },
    ],
  },
];

/** The player dashboard: the lobby menu down the left, the page beside it. */
export function DashboardLayout({
  accountName,
  children,
}: {
  accountName: string | null;
  children: ReactNode;
}) {
  return (
    <DashboardShell sections={sections} accountName={accountName}>
      {children}
    </DashboardShell>
  );
}
