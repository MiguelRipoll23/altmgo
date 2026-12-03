'use client';

import { Slot } from '@radix-ui/react-slot';
import type { VariantProps } from 'class-variance-authority';
import { buttonVariants } from './buttonVariants';
import type { ComponentProps } from 'react';
import { cn } from '../../lib/utils';

/**
 * The button, in the four weights the dashboard uses.
 *
 * `asChild` lets a link wear the button's styling without becoming a button:
 * an element is only a button when it performs an action on the current page,
 * and navigation is a link however it looks. A link that opens another page has
 * to be a link for the middle-click, the copy-address and the status bar.
 */

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Component = asChild ? Slot : 'button';

  return <Component className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}

export { Button, buttonVariants };
