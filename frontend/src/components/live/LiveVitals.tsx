import { HealthColor, StaminaColor, StaminaParts } from '../../lib/live/liveColors';

/** The two bars of the game's name plate: health, and under it stamina in four parts. */
export function LiveVitals({ health, stamina }: { health: number; stamina: number }) {
  return (
    <span className="block space-y-0.5">
      <Meter label="Health" value={health}>
        <span className="block h-1.5 bg-black/60">
          <span className="block h-full" style={{ width: `${health}%`, background: HealthColor }} />
        </span>
      </Meter>
      <Meter label="Stamina" value={stamina}>
        <span className="flex gap-0.5">
          {Array.from({ length: StaminaParts }, (_, part) => (
            <span key={part} className="h-[3px] flex-1 bg-black/60">
              <span
                className="block h-full"
                style={{ width: `${partFilled(stamina, part) * 100}%`, background: StaminaColor }}
              />
            </span>
          ))}
        </span>
      </Meter>
    </span>
  );
}

function Meter({ label, value, children }: { label: string; value: number; children: React.ReactNode }) {
  return (
    <span
      className="block"
      role="meter"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {children}
    </span>
  );
}

/** How much of one of the bar's parts a value out of 100 fills, from 0 to 1. */
function partFilled(value: number, part: number): number {
  return Math.min(1, Math.max(0, (value / 100) * StaminaParts - part));
}
