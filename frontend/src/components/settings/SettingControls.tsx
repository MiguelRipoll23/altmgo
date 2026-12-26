'use client';

import { Minus, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { Button } from '../ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';

/**
 * One setting's row: its name and an optional line on what it does to the left,
 * the control to the right, and the deployment's value under the name when the
 * setting differs from it.
 */
export function SettingRow({
  label,
  hint,
  changedFrom,
  children,
}: {
  label: string;
  hint?: string;
  /** The deployment's value, written out, when the setting no longer holds it. */
  changedFrom?: string | null;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 border-b border-border/60 py-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <p className="text-base font-semibold text-foreground">{label}</p>
        {hint === undefined ? null : <p className="text-sm text-muted-foreground">{hint}</p>}
        {changedFrom === undefined || changedFrom === null ? null : (
          <p className="text-xs text-mgo-orange">Default: {changedFrom}</p>
        )}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

/** A whole number with buttons either side, held to its range. */
export function NumberStepper({
  value,
  minimum,
  maximum,
  step = 1,
  unit,
  label,
  onChange,
}: {
  value: number;
  minimum: number;
  maximum: number;
  /** How far apart the values are, counted from the minimum. */
  step?: number;
  unit?: string;
  label: string;
  onChange: (value: number) => void;
}) {
  const clamp = (next: number) =>
    Math.min(maximum, Math.max(minimum, minimum + Math.floor((next - minimum) / step) * step));

  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        size="icon"
        variant="outline"
        aria-label={`Fewer ${label}`}
        disabled={value <= minimum}
        onClick={() => onChange(clamp(value - step))}
      >
        <Minus aria-hidden="true" />
      </Button>
      <input
        type="number"
        inputMode="numeric"
        aria-label={label}
        min={minimum}
        max={maximum}
        step={step}
        value={value}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (Number.isFinite(next)) {
            onChange(clamp(Math.round(next)));
          }
        }}
        className="h-10 w-16 rounded-md border border-input bg-transparent text-center font-display text-lg font-bold tabular-nums text-foreground [appearance:textfield] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-inner-spin-button]:appearance-none"
      />
      <Button
        type="button"
        size="icon"
        variant="outline"
        aria-label={`More ${label}`}
        disabled={value >= maximum}
        onClick={() => onChange(clamp(value + step))}
      >
        <Plus aria-hidden="true" />
      </Button>
      {unit === undefined ? null : <span className="w-10 text-sm text-muted-foreground">{unit}</span>}
    </div>
  );
}

/** A whole number on a slider, its value written beside it. */
export function SliderField({
  value,
  minimum,
  maximum,
  label,
  onChange,
}: {
  value: number;
  minimum: number;
  maximum: number;
  label: string;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex w-full items-center gap-4 sm:w-72">
      <input
        type="range"
        aria-label={label}
        min={minimum}
        max={maximum}
        step={1}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-2 flex-1 cursor-pointer accent-mgo-orange"
      />
      <span className="w-8 text-right font-display text-lg font-bold tabular-nums text-foreground">{value}</span>
    </div>
  );
}

/** An on/off switch. */
export function SwitchField({
  checked,
  label,
  disabled = false,
  onChange,
}: {
  checked: boolean;
  label: string;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-7 w-12 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'border-mgo-orange bg-mgo-orange/80' : 'border-border bg-white/10',
      )}
    >
      <span
        className={cn(
          'inline-block size-5 rounded-full bg-white shadow transition-transform',
          checked ? 'translate-x-6' : 'translate-x-1',
        )}
      />
    </button>
  );
}

/** A choice from a fixed list. */
export function ChoiceField<T extends string | number>({
  value,
  options,
  label,
  className,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  label: string;
  className?: string;
  onChange: (value: T) => void;
}) {
  return (
    <Select
      value={String(value)}
      onValueChange={(choice) => {
        const option = options.find((candidate) => String(candidate.value) === choice);
        if (option !== undefined) {
          onChange(option.value);
        }
      }}
    >
      <SelectTrigger aria-label={label} className={cn('w-full sm:w-56', className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={String(option.value)} value={String(option.value)}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
