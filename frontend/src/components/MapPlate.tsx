import { useId } from 'react';
import { mapInitials, mapName } from '../lib/maps';
import { PlateHeight, PlateWidth, mapPlateShape } from '../lib/mapPlateUtils';
import { cn } from '../lib/utils';

/**
 * A map drawn as a tactical sheet: contour lines, cover blocks, routes and a
 * crosshair, with the map's initials stencilled across it the way the lobby's
 * join screen abbreviates a map ("M.M.").
 *
 * It is SVG so it stays sharp at any size — the same drawing is a card's band and
 * the detail page's header. It fills its box; the caller sets the ratio.
 */
export function MapPlate({ map, className }: { map: number; className?: string }) {
  const shape = mapPlateShape(map);
  const id = useId().replace(/:/g, '');
  const known = map !== 0;

  return (
    <svg
      viewBox={`0 0 ${PlateWidth} ${PlateHeight}`}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={mapName(map)}
      className={cn('block size-full', className)}
    >
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#16302f" />
          <stop offset="1" stopColor="#0b1213" />
        </linearGradient>
        <pattern id={`${id}-grid`} width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M10 0H0V10" fill="none" stroke="#6fcbc2" strokeOpacity="0.09" strokeWidth="0.3" />
        </pattern>
        <pattern id={`${id}-hatch`} width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M0 0V2" stroke="#f0913a" strokeOpacity="0.55" strokeWidth="0.5" />
        </pattern>
      </defs>

      <rect width={PlateWidth} height={PlateHeight} fill={`url(#${id}-sky)`} />
      <rect width={PlateWidth} height={PlateHeight} fill={`url(#${id}-grid)`} />

      {known ? (
        <>
          {shape.contours.map((path, index) => (
            <path
              key={index}
              d={path}
              fill="#6fcbc2"
              fillOpacity={0.025 + index * 0.012}
              stroke="#6fcbc2"
              strokeOpacity={0.18 + index * 0.06}
              strokeWidth={index === shape.contours.length - 1 ? 0.6 : 0.35}
            />
          ))}

          {shape.routes.map((path, index) => (
            <path
              key={index}
              d={path}
              fill="none"
              stroke="#e8eeee"
              strokeOpacity="0.22"
              strokeWidth="0.5"
              strokeDasharray="2 1.5"
            />
          ))}

          {shape.blocks.map((block, index) => (
            <rect
              key={index}
              x={block.x}
              y={block.y}
              width={block.width}
              height={block.height}
              transform={`rotate(${block.rotation.toFixed(1)} ${(block.x + block.width / 2).toFixed(1)} ${(block.y + block.height / 2).toFixed(1)})`}
              fill={index % 4 === 0 ? `url(#${id}-hatch)` : '#0b1213'}
              fillOpacity={index % 4 === 0 ? 1 : 0.7}
              stroke={index % 4 === 0 ? '#f0913a' : '#8fa3a6'}
              strokeOpacity="0.7"
              strokeWidth="0.4"
            />
          ))}

          <g stroke="#f0913a" strokeWidth="0.5" fill="none">
            <circle cx={shape.marker.x} cy={shape.marker.y} r="4" />
            <path
              d={`M${shape.marker.x - 7} ${shape.marker.y}h4M${shape.marker.x + 3} ${shape.marker.y}h4M${shape.marker.x} ${shape.marker.y - 7}v4M${shape.marker.x} ${shape.marker.y + 3}v4`}
            />
          </g>
        </>
      ) : null}

      <text
        x={PlateWidth - 8}
        y={PlateHeight - 30}
        textAnchor="end"
        style={{ fontFamily: "var(--font-display), sans-serif" }}
        fontWeight="800"
        fontSize="30"
        letterSpacing="1"
        fill="#e8eeee"
        fillOpacity="0.1"
      >
        {known ? mapInitials(map) : 'N/A'}
      </text>

      {/* Corner ticks, as the lobby frames its panels. */}
      <g stroke="#6fcbc2" strokeOpacity="0.6" strokeWidth="0.6" fill="none">
        <path d="M3 9V3H9" />
        <path d={`M${PlateWidth - 9} 3H${PlateWidth - 3}V9`} />
        <path d={`M3 ${PlateHeight - 9}V${PlateHeight - 3}H9`} />
        <path d={`M${PlateWidth - 9} ${PlateHeight - 3}H${PlateWidth - 3}V${PlateHeight - 9}`} />
      </g>
    </svg>
  );
}
