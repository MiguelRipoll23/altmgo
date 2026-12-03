'use client';

import { Menu, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { cn } from '../lib/utils';
import { AccountMenu } from './AccountMenu';
import { FrameClock } from './FrameClock';
import { SidebarNav, currentSection, type SidebarSection } from './SidebarNav';

/**
 * The lobby frame every dashboard page is drawn in.
 *
 * It is the game's own screen layout: the clock printed above the frame, the
 * menu down the left beside a spine naming the lobby, the page in a glass panel
 * whose top right carries the player's name bar, a rail at the right edge, and
 * the selected option's description read out along the foot.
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
          'fixed inset-y-0 left-0 z-50 flex w-80 max-w-[88vw] flex-col gap-5 border-r border-border bg-[#0b1011]/95 px-4 pb-5 pt-5 transition-transform duration-200 ease-out lg:translate-x-0 lg:bg-transparent lg:backdrop-blur-none',
          drawerOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="mgo-title text-2xl">
              <span className="text-mgo-orange">Alt</span>MGO
            </p>
            <div className="mt-1 flex items-stretch gap-2" aria-hidden="true">
              <span className="w-0.5 bg-foreground/40" />
              <p className="mgo-microtext">
                Main menu tv · key sentence 2584
                <br />
                AltMGO lobby system · application
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="p-1 text-muted-foreground hover:text-foreground lg:hidden"
            aria-label="Close the menu"
          >
            <X className="size-5" />
          </button>
        </div>

        <p className="mgo-label -mb-3 pl-9 text-sm">Game type</p>

        <SidebarNav sections={sections} />

        <p className="mgo-microtext pl-9">ver. 2.0 · altmgo network</p>
      </aside>

      <div className="lg:pl-80">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-background/85 px-4 py-2 backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:px-8 lg:pt-6 lg:backdrop-blur-none">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="mgo-cut-small bg-primary p-2 text-primary-foreground lg:hidden"
            aria-label="Open the menu"
            aria-expanded={drawerOpen}
            aria-controls="frame-navigation"
          >
            <Menu className="size-5" />
          </button>

          <FrameClock />
        </header>

        <div className="flex gap-3 px-3 pb-6 sm:px-6 lg:px-8">
          <main className="mgo-panel min-w-0 flex-1 border-x-[6px] border-x-[#25302f]">
            <div className="flex justify-end border-b border-border/70 bg-white/[0.02]">
              <div className="w-full max-w-md">
                <AccountMenu accountName={accountName} />
              </div>
            </div>

            <div className="px-4 py-6 sm:px-8 sm:py-8">{children}</div>

            {section === undefined ? null : (
              <footer className="border-t border-border/70 px-4 py-5 sm:px-8">
                <p className="text-lg leading-snug text-foreground/90 sm:text-xl">
                  {section.description}
                </p>
              </footer>
            )}
          </main>

          <div className="hidden w-8 shrink-0 items-center justify-center bg-white/[0.03] xl:flex" aria-hidden="true">
            <span className="mgo-rail-text text-sm">AltMGO · Online</span>
          </div>
        </div>
      </div>
    </div>
  );
}
