'use client';

import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '../lib/utils';

/** A page a section is split into, with an address of its own. */
export type SidebarSubSection = { path: string; label: string };

/** One option of the menu, and the sub-options it opens into. */
export type SidebarSection = {
  path: string;
  label: string;
  icon: LucideIcon;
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
 * The lobby menu down the side of the frame.
 *
 * It is drawn as the game draws its own: an orange glass block with a solid
 * rail down its left, a heading row cut at its top-left corner, and options
 * whose text carries a faint ghost of itself. The option being read is lit in
 * bright orange, cut at the same corner, with the shadow of that background
 * fallen behind it. A section that is more than one page opens its sub-options
 * under it while the reader is inside it.
 */
export function SidebarNav({ sections }: { sections: SidebarSection[] }) {
  const pathname = usePathname();
  const selected = currentSection(sections, pathname);

  return (
    <nav aria-label="Main menu" className="flex min-h-0 flex-1 gap-2">
      <div className="mgo-spine flex w-7 shrink-0 items-start justify-center bg-gradient-to-b from-mgo-orange to-mgo-orange-deep/70 py-3 text-sm text-black/75">
        AltMGO Lobby
      </div>

      <div className="mgo-menu flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain pb-3 pr-3">
        <p className="mgo-menu-heading px-4 py-2 text-xl font-semibold">Main Menu</p>

        <ul className="mt-1 flex flex-col">
          {sections.map((section) => {
            const isSelected = section === selected;
            const destination = section.children?.[0]?.path ?? section.path;

            return (
              <li key={section.path} className="flex flex-col">
                <Link
                  href={destination}
                  aria-current={isSelected && section.children === undefined ? 'page' : undefined}
                  className={cn(
                    'mgo-menu-item px-4 py-2 text-lg',
                    isSelected && 'mgo-selected font-semibold',
                  )}
                >
                  <section.icon className="size-4 shrink-0 opacity-80" aria-hidden="true" />
                  <span className="truncate">{section.label}</span>
                  {isSelected ? (
                    <span className="mgo-halftone pointer-events-none absolute inset-y-1 right-2 w-20" aria-hidden="true" />
                  ) : null}
                </Link>

                {isSelected && section.children !== undefined ? (
                  <ul className="mb-1 ml-9 mt-2 flex flex-col border-l-2 border-mgo-teal/50">
                    {section.children.map((child) => {
                      const active = containsPage(child, pathname);

                      return (
                        <li key={child.path}>
                          <Link
                            href={child.path}
                            aria-current={active ? 'page' : undefined}
                            className={cn(
                              'block px-3 py-1.5 font-label text-sm uppercase tracking-[0.14em] transition-colors',
                              active
                                ? 'bg-mgo-teal/15 text-white'
                                : 'text-[rgba(236,222,208,0.75)] hover:text-white',
                            )}
                          >
                            {active ? '▸ ' : ''}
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
