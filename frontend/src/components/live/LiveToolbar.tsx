import type { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Button } from '../ui/button';

export type LiveTool = { label: string; icon: LucideIcon; isOn: boolean; onToggle: () => void };

/** The buttons that open and close what is laid over the live view. */
export function LiveToolbar({ tools }: { tools: LiveTool[] }) {
  return (
    <div className="flex gap-1">
      {tools.map(({ label, icon: Icon, isOn, onToggle }) => (
        <Button
          key={label}
          variant="outline"
          size="sm"
          aria-pressed={isOn}
          onClick={onToggle}
          className={cn('bg-black/70', isOn && 'border-mgo-orange text-white')}
        >
          <Icon aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">{label}</span>
        </Button>
      ))}
    </div>
  );
}
