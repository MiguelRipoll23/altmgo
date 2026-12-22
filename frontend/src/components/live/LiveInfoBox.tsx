import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

/** The box at the right of the game's screens that says what is being played. */
export function LiveInfoBox({ children, className }: { children: ReactNode; className?: string }) {
  return <dl className={cn('mgo-game-box font-display text-sm font-semibold sm:text-base', className)}>{children}</dl>;
}

/** One line of it, with the value at the far end, or under the label where it is `stacked`. */
export function LiveInfo({
  label,
  isStacked = false,
  children,
}: {
  label: string;
  isStacked?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={cn('min-w-0 px-3 py-0.5', isStacked ? '' : 'flex items-baseline justify-between gap-4')}>
      <dt className={cn('uppercase text-white/75', isStacked && 'text-[10px] leading-tight sm:text-xs')}>{label}</dt>
      <dd className="truncate tabular-nums text-[#ffc04d]">{children}</dd>
    </div>
  );
}
