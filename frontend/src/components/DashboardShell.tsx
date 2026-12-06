'use client';

import { Menu, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { cn } from '../lib/utils';
import { AccountMenu } from './AccountMenu';
import { ServerCounts } from './ServerCounts';
import { SidebarNav, currentSection, type SidebarSection } from './SidebarNav';

/**
 * The lobby frame every dashboard page is drawn in.
 *
 * The menu runs down the left beside a spine naming the lobby, with the player's
 * account bar under it; the top bar carries the server's live counts across the page,
 * and the selected option's description is read out along the foot.
 *
 * On a narrow window the menu is a drawer over the page, opened from the bar at
 * the top and closed by any navigation, by a tap behind it or by Escape.
 */
export function DashboardShell({
  sections,
  accountName,
  children,
}: {
  sections: SidebarSection[];
  accountName: string | null;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const section = currentSection(sections, pathname);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
      }
    };

    window.addEventListener('keydown', onKey);

    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="min-h-screen">
      {drawerOpen ? (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
      ) : null}

      <aside
        id="frame-navigation"
        className={cn(
          'mgo-sidebar fixed inset-y-0 left-0 z-50 flex w-72 max-w-[88vw] flex-col transition-transform duration-200 ease-out lg:translate-x-0',
          drawerOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <header className="mgo-sidebar-header">
          <div className="mgo-sidebar-header-bar flex items-center gap-2 px-3 py-1">
            <span className="mgo-sidebar-header-badge px-2 font-display text-[0.65rem] font-extrabold uppercase tracking-wider">
              MGO
            </span>
            <span className="truncate font-display text-xs font-extrabold uppercase tracking-[0.12em] text-white/90">
              Lobby
            </span>

            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="ml-auto p-0.5 text-white/70 hover:text-white lg:hidden"
              aria-label="Close the menu"
            >
              <X className="size-5" />
            </button>
          </div>

          <p className="mgo-title px-3 py-2 text-2xl">
            <span className="text-mgo-orange">Alt</span>MGO
          </p>
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 py-5">
          <SidebarNav sections={sections} />

          <div className="mt-auto">
            <AccountMenu accountName={accountName} />
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col lg:pl-72">
        <header className="sticky top-0 z-30 flex items-stretch border-b border-border/70 bg-background/85 backdrop-blur">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="bg-primary px-3 text-primary-foreground lg:hidden"
            aria-label="Open the menu"
            aria-expanded={drawerOpen}
            aria-controls="frame-navigation"
          >
            <Menu className="size-5" />
          </button>

          <ServerCounts />
        </header>

        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:pl-4 lg:pr-8">{children}</main>

        {section === undefined ? null : (
          <footer className="border-t border-border/70 px-4 py-3 sm:px-6 lg:pl-4 lg:pr-8">
            <p className="text-base leading-snug text-foreground/80">{section.description}</p>
          </footer>
        )}
      </div>
    </div>
  );
}
