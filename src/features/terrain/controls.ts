import { bounded, pan, type Camera } from './camera.ts';
import { clamp, type Ground, type Land } from './land.ts';
import type { Direction } from '../play/geometry.ts';

// Horizontal ground movement in metres, independent of zoom, pitch and relief.
export function stepGround(
  land: Land,
  point: Ground,
  bearing: number,
  direction: Direction,
  yards = 5,
): Ground {
  const side = direction === 'left' ? -1 : direction === 'right' ? 1 : 0;
  const forward = direction === 'forward' ? 1 : direction === 'back' ? -1 : 0;
  const sin = Math.sin(bearing),
    cos = Math.cos(bearing);
  return {
    x: clamp(point.x + yards * 0.9144 * (cos * side + sin * forward), 0, land.area.width),
    z: clamp(point.z + yards * 0.9144 * (sin * side - cos * forward), 0, land.area.depth),
  };
}

export function zoomLabel(initialRange: number, range: number) {
  return 'Zoom ' + Math.round((100 * initialRange) / range) + ' percent';
}

interface Touch {
  pageX: number;
  pageY: number;
}

// A quick second finger can lift without a move event. Check the release
// too, since native move events may be coalesced while the renderer is busy.
export function isMapTap(start: { x: number; y: number }, end: Touch, elapsed: number) {
  return elapsed < 500 && Math.hypot(end.pageX - start.x, end.pageY - start.y) < 6;
}
export function contact(touches: readonly Touch[]) {
  const a = touches[0]!,
    b = touches[1] ?? a;
  return {
    x: (a.pageX + b.pageX) / 2,
    y: (a.pageY + b.pageY) / 2,
    gap: Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY),
  };
}
export function drag(
  camera: Camera,
  from: ReturnType<typeof contact>,
  to: ReturnType<typeof contact>,
  height: number,
  moving: boolean,
) {
  const dx = to.x - from.x,
    dy = to.y - from.y;
  if (from.gap > 0 && to.gap > 0)
    return bounded({ ...pan(camera, dx, dy, height), range: (camera.range * from.gap) / to.gap });
  if (moving) return pan(camera, dx, dy, height);
  return bounded({ ...camera, yaw: camera.yaw - dx * 0.008, pitch: camera.pitch + dy * 0.005 });
}
