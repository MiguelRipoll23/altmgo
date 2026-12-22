'use client';

import { Maximize, Minus, Plus } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { LiveGame } from '../../lib/live/liveGameTypes';
import { LiveMapPainter } from '../../lib/live/liveMapPainter';
import { groundFloor, mapSheet, projectPoint } from '../../lib/live/liveMapSheets';
import { WholeMap, mapView, panned, placeOf, zoomed, type MapCamera } from '../../lib/live/liveMapView';
import { LiveMotion } from '../../lib/live/liveMotion';
import { mapName } from '../../lib/maps';
import { cn } from '../../lib/utils';
import { Button } from '../ui/button';

/** How close the pointer has to be to a marker to pick it, in pixels. */
const PickPixels = 26;

/** A press that moved less than this was a click rather than a drag. */
const DragPixels = 4;

const ZoomStep = 1.4;

/** How far in the map goes to somebody who is followed from the whole of it. */
const FollowZoom = 2.2;

/**
 * The overhead map, drawn as the game draws it, with everybody on it.
 *
 * It can be dragged and magnified. Following a player keeps them in the middle, and
 * dragging lets go of them.
 */
export function LiveMap({
  game,
  followed,
  onFollow,
}: {
  game: LiveGame;
  followed: number | null;
  onFollow: (slot: number | null) => void;
}) {
  const { map } = game.room;
  const sheet = mapSheet(map);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraRef = useRef<MapCamera>(WholeMap);
  const motionRef = useRef(new LiveMotion());
  const hoveredRef = useRef<number | null>(null);
  const dragRef = useRef<{ x: number; y: number; isMoved: boolean } | null>(null);
  const [floor, setFloor] = useState<string | null>(null);
  const shownFloor = floor !== null && sheet.floors.includes(floor) ? floor : groundFloor(sheet);
  const sceneRef = useRef({ game, followed, floor: shownFloor });
  sceneRef.current = { game, followed, floor: shownFloor };

  useEffect(() => {
    cameraRef.current = WholeMap;
    setFloor(null);
  }, [map]);

  useEffect(() => {
    if (followed !== null && cameraRef.current.zoom < FollowZoom) {
      cameraRef.current = { ...cameraRef.current, zoom: FollowZoom };
    }
  }, [followed]);

  // The map is drawn at the screen's own pace, between the room's ten updates a second.
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');

    if (!canvas || !context) {
      return;
    }

    const motion = motionRef.current;
    const painter = new LiveMapPainter(motion);
    let frame = 0;

    const draw = () => {
      frame = window.requestAnimationFrame(draw);
      const { clientWidth: width, clientHeight: height } = canvas;
      const ratio = window.devicePixelRatio || 1;

      if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }

      const now = performance.now();
      const scene = sceneRef.current;
      const pose = scene.followed === null ? null : motion.poseOf(scene.followed, now);

      if (pose !== null) {
        cameraRef.current = {
          ...cameraRef.current,
          ...projectPoint(mapSheet(scene.game.room.map), pose.x, pose.z),
        };
      }

      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      painter.paint(context, width, height, {
        ...scene,
        camera: cameraRef.current,
        hovered: hoveredRef.current,
        now,
      });
    };

    draw();

    return () => window.cancelAnimationFrame(frame);
  }, []);

  function currentView() {
    const canvas = canvasRef.current;

    return mapView(sheet, cameraRef.current, canvas?.clientWidth ?? 1, canvas?.clientHeight ?? 1);
  }

  function zoom(factor: number, at?: { x: number; y: number }) {
    const canvas = canvasRef.current;
    const middle = { x: (canvas?.clientWidth ?? 0) / 2, y: (canvas?.clientHeight ?? 0) / 2 };
    cameraRef.current = zoomed(cameraRef.current, currentView(), factor, at ?? middle);
  }

  // A wheel over the map magnifies it instead of scrolling the page, which only a
  // listener that is not passive may ask for.
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  useEffect(() => {
    const canvas = canvasRef.current;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      zoomRef.current(Math.exp(-event.deltaY / 400), { x: event.offsetX, y: event.offsetY });
    };

    canvas?.addEventListener('wheel', onWheel, { passive: false });

    return () => canvas?.removeEventListener('wheel', onWheel);
  }, []);

  function slotAt(event: PointerEvent<HTMLCanvasElement>): number | null {
    const view = currentView();
    const { offsetX, offsetY } = event.nativeEvent;
    const near = game.actors
      .map((actor) => {
        const { x, y } = placeOf(sheet, view, actor.x, actor.z);

        return { slot: actor.slot, distance: Math.hypot(x - offsetX, y - offsetY) };
      })
      .sort((left, right) => left.distance - right.distance)[0];

    return near !== undefined && near.distance <= PickPixels ? near.slot : null;
  }

  function onPointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const drag = dragRef.current;

    if (drag === null) {
      hoveredRef.current = slotAt(event);
      event.currentTarget.style.cursor = hoveredRef.current === null ? 'grab' : 'pointer';
      return;
    }

    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;

    if (!drag.isMoved && Math.hypot(dx, dy) < DragPixels) {
      return;
    }

    if (!drag.isMoved && followed !== null) {
      onFollow(null);
    }

    cameraRef.current = panned(cameraRef.current, currentView(), dx, dy);
    dragRef.current = { x: event.clientX, y: event.clientY, isMoved: true };
  }

  return (
    <>
      <canvas
        ref={canvasRef}
        className="absolute inset-0 size-full touch-none"
        role="img"
        aria-label={map === null ? 'Map' : `Overhead map of ${mapName(map)}`}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          dragRef.current = { x: event.clientX, y: event.clientY, isMoved: false };
        }}
        onPointerMove={onPointerMove}
        onPointerUp={(event) => {
          if (dragRef.current?.isMoved === false) {
            const slot = slotAt(event);
            onFollow(slot === followed ? null : slot);
          }

          dragRef.current = null;
        }}
        onPointerCancel={() => {
          dragRef.current = null;
        }}
        onPointerLeave={() => {
          hoveredRef.current = null;
        }}
      />

      <div className="absolute bottom-3 right-3 flex flex-col-reverse items-end gap-2 sm:flex-row-reverse sm:items-center">
        <div className="flex gap-1">
          <Button variant="outline" size="icon" aria-label="Zoom in" onClick={() => zoom(ZoomStep)}>
            <Plus aria-hidden="true" />
          </Button>
          <Button variant="outline" size="icon" aria-label="Zoom out" onClick={() => zoom(1 / ZoomStep)}>
            <Minus aria-hidden="true" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Show the whole map"
            onClick={() => {
              onFollow(null);
              cameraRef.current = WholeMap;
            }}
          >
            <Maximize aria-hidden="true" />
          </Button>
        </div>

        {/* A phone has no room for these on the bottom row, so they stand clear of the chat. */}
        {sheet.floors.length < 2 ? null : (
          <div className="flex flex-col gap-1 max-sm:mb-44 sm:flex-row-reverse" role="group" aria-label="Floor">
            {[...sheet.floors].reverse().map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={name === shownFloor}
                onClick={() => setFloor(name)}
                className={cn(
                  'min-w-12 border px-2 py-0.5 font-label text-sm',
                  name === shownFloor
                    ? 'border-mgo-orange bg-mgo-orange/25 text-white'
                    : 'border-border bg-black/60 text-muted-foreground hover:text-white',
                )}
              >
                {name}
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
