'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '../lib/utils';

/** A page a section is split into, with an address of its own. */
export type SidebarSubSection = { path: string; label: string };

/** One option of the menu, and the sub-options it opens into. */
export type SidebarSection = {
  path: string;
  label: string;
  /** The line the frame's foot reads out while this option is selected. */
  description: string;
  children?: SidebarSubSection[];
};

/** Whether a path is this section's page or a page under it. */
export function containsPage(section: { path: string }, pathname: string): boolean {
  return pathname === section.path || pathname.startsWith(`${section.path}/`);
}

/**
 * The section the reader is in. The overview's path is a prefix of every other
 * section's, so it is only the overview when nothing longer matches.
 */
export function currentSection(
  sections: SidebarSection[],
  pathname: string,
): SidebarSection | undefined {
  return [...sections]
    .sort((left, right) => right.path.length - left.path.length)
    .find((section) => containsPage(section, pathname));
}

/**
 * The lobby menu down the side of the frame, drawn as the game draws its own:
 * the "Sidebar menu" caption in teal, an orange spine naming the site, and an
 * orange glass block of options with a solid rail down its left. The option
 * being read is a solid orange row. A section that is more than one page opens
 * its sub-options under it while the reader is inside it.
 */
export function SidebarNav({ sections }: { sections: SidebarSection[] }) {
  const pathname = usePathname();
  const selected = currentSection(sections, pathname);

  return (
    <nav aria-label="Main menu" className="flex min-h-0 flex-col gap-1">
      <p className="mgo-label pl-9 text-sm">Sidebar menu</p>

      <div className="flex min-h-0 gap-1.5">
        <div className="mgo-spine flex w-7 shrink-0 items-start justify-center bg-gradient-to-b from-mgo-orange to-mgo-orange-deep/60 py-3 text-xs text-black/80">
          AltMGO Web
        </div>

        <ul className="mgo-menu flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain pb-2 pr-2">
          {sections.map((section) => {
            const isSelected = section === selected;
            const destination = section.children?.[0]?.path ?? section.path;

            return (
              <li key={section.path} className="flex flex-col">
                <Link
                  href={destination}
                  aria-current={isSelected && section.children === undefined ? 'page' : undefined}
                  className={cn('mgo-menu-item px-3 py-1.5 text-lg', isSelected && 'mgo-selected font-semibold')}
                >
                  <span className="truncate">{section.label}</span>
                </Link>

                {isSelected && section.children !== undefined ? (
                  <ul className="flex flex-col bg-black/25 py-1">
                    {section.children.map((child) => {
                      const active = containsPage(child, pathname);

                      return (
                        <li key={child.path}>
                          <Link
                            href={child.path}
                            aria-current={active ? 'page' : undefined}
                            className={cn(
                              'block py-1 pl-6 pr-3 text-base transition-colors',
                              active
                                ? 'font-semibold text-mgo-orange-bright'
                                : 'text-[rgba(236,222,208,0.7)] hover:text-white',
                            )}
                          >
                            {child.label}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
