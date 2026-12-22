import { projectPoint, type MapSheet } from './liveMapSheets';

/** What part of the sheet is on screen: its centre, 0 to 1, and how far it is magnified. */
export type MapCamera = { u: number; v: number; zoom: number };

export const WholeMap: MapCamera = { u: 0.5, v: 0.5, zoom: 1 };
export const MaximumZoom = 8;

/** The sheet as it lies on the canvas, in CSS pixels. */
export type MapView = { left: number; top: number; width: number; height: number };

/** Lays a sheet on a canvas: whole at zoom 1, whatever the shape of either. */
export function mapView(sheet: MapSheet, camera: MapCamera, canvasWidth: number, canvasHeight: number): MapView {
  const fit = Math.min(canvasWidth / sheet.width, canvasHeight / sheet.depth) * camera.zoom;
  const width = sheet.width * fit;
  const height = sheet.depth * fit;

  return {
    left: canvasWidth / 2 - camera.u * width,
    top: canvasHeight / 2 - camera.v * height,
    width,
    height,
  };
}

/** Where a point of the stage is on the canvas. */
export function placeOf(sheet: MapSheet, view: MapView, x: number, z: number): { x: number; y: number } {
  const { u, v } = projectPoint(sheet, x, z);

  return { x: view.left + u * view.width, y: view.top + v * view.height };
}

/** Moves the camera by a drag, keeping its centre on the sheet. */
export function panned(camera: MapCamera, view: MapView, dx: number, dy: number): MapCamera {
  return {
    ...camera,
    u: clamp(camera.u - dx / view.width, 0, 1),
    v: clamp(camera.v - dy / view.height, 0, 1),
  };
}

/** Magnifies about a point of the canvas, which stays where it is. */
export function zoomed(
  camera: MapCamera,
  view: MapView,
  factor: number,
  at: { x: number; y: number },
): MapCamera {
  const zoom = clamp(camera.zoom * factor, 1, MaximumZoom);

  if (zoom === 1) {
    return WholeMap;
  }

  const change = camera.zoom / zoom;
  const u = (at.x - view.left) / view.width;
  const v = (at.y - view.top) / view.height;

  return { zoom, u: clamp(u + (camera.u - u) * change, 0, 1), v: clamp(v + (camera.v - v) * change, 0, 1) };
}

function clamp(value: number, least: number, most: number): number {
  return Math.min(most, Math.max(least, value));
}
