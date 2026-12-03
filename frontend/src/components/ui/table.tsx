import type { ComponentProps } from 'react';
import { cn } from '../../lib/utils';

/**
 * The table a list of results is rendered in.
 *
 * A horizontal scroll wrapper sits on the table rather than on its container,
 * because a dashboard table carries a fixed set of columns that a narrow
 * window cannot fit: scrolling the table sideways keeps the header row attached
 * to its cells, which scrolling the page does not.
 */
function Table({ className, ...props }: ComponentProps<'table'>) {
  return (
    <div className="relative w-full overflow-x-auto">
      <table className={cn('w-full caption-bottom border-separate border-spacing-y-1 text-base', className)} {...props} />
    </div>
  );
}

function TableHeader({ className, ...props }: ComponentProps<'thead'>) {
  return <thead className={cn('[&_tr]:bg-transparent', className)} {...props} />;
}

function TableBody({ className, ...props }: ComponentProps<'tbody'>) {
  return <tbody className={cn('[&_tr:last-child]:border-0', className)} {...props} />;
}

function TableRow({ className, ...props }: ComponentProps<'tr'>) {
  return (
    <tr
      className={cn('mgo-strip transition-colors hover:bg-primary/15', className)}
      {...props}
    />
  );
}

function TableHead({ className, ...props }: ComponentProps<'th'>) {
  return (
    <th
      className={cn(
        'mgo-label h-9 whitespace-nowrap px-3 text-left align-bottom text-sm',
        className,
      )}
      {...props}
    />
  );
}

function TableCell({ className, ...props }: ComponentProps<'td'>) {
  return <td className={cn('px-3 py-2.5 align-middle text-foreground/90', className)} {...props} />;
}

export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell };
