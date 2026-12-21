import { bounded, degrees, pan, type Camera } from './camera.ts';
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

export const cameraHelp =
  'Drag to pan. Slide two fingers up or down to tilt, twist to rotate or pinch to zoom.';

interface Touch {
  identifier?: string | number;
  pageX: number;
  pageY: number;
}

// A quick second finger can lift without a move event. Check the release
// too, since native move events may be coalesced while the renderer is busy.
export function isMapTap(start: { x: number; y: number }, end: Touch, elapsed: number) {
  return elapsed < 500 && Math.hypot(end.pageX - start.x, end.pageY - start.y) < 6;
}
export function contact(touches: readonly Touch[]) {
  let a = touches[0]!,
    b = touches[1] ?? a;
  // Touch array order can change between frames. Keep the same axis for twists.
  if (Number(a.identifier) > Number(b.identifier)) [a, b] = [b, a];
  return {
    x: (a.pageX + b.pageX) / 2,
    y: (a.pageY + b.pageY) / 2,
    gap: Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY),
    angle: Math.atan2(b.pageY - a.pageY, b.pageX - a.pageX),
    verticalGap: b.pageY - a.pageY,
  };
}

// Ease out of the finger jitter threshold without a jump on the first frame.
function smoothStart(delta: number, threshold: number) {
  const t = clamp((Math.abs(delta) - threshold) / (2 * threshold), 0, 1);
  return delta * t * t * (3 - 2 * t);
}

// Measure from the initial contacts, so jitter never accumulates between frames.
function drag(
  camera: Camera,
  from: ReturnType<typeof contact>,
  to: ReturnType<typeof contact>,
  height: number,
  flat: boolean,
  pair: boolean,
) {
  const dx = to.x - from.x,
    dy = to.y - from.y;
  const pinch = pair ? smoothStart(to.gap - from.gap, 4) : 0;
  const range = pinch ? (camera.range * from.gap) / (from.gap + pinch) : camera.range;
  if (flat) {
    const { focus } = pan({ ...camera, yaw: 0, pitch: Math.PI / 2 }, dx, dy, height);
    return bounded({ ...camera, focus, range });
  }
  if (!pair) return pan(camera, dx, dy, height);

  const delta = to.angle - from.angle;
  const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
  // Only a shared vertical motion should tilt. A stationary finger on a
  // one-sided pinch or twist must not pull the horizon with it.
  const spreadY = Math.abs(to.verticalGap - from.verticalGap) / 2;
  const sharedY = Math.sign(dy) * Math.max(0, Math.abs(dy) - spreadY);
  return bounded({
    ...camera,
    range,
    pitch: camera.pitch + smoothStart(sharedY, 5) * 0.005,
    yaw: camera.yaw - smoothStart(turn, 3 * degrees),
  });
}

export function cameraGesture(
  camera: Camera,
  touches: readonly Touch[],
  height: number,
  flat = false,
) {
  let count = touches.length;
  let from = contact(touches);
  let current = camera;
  let tap = count === 1;
  return {
    update(points: readonly Touch[]) {
      if (!points.length) return;
      const to = contact(points);
      // Rebase on the last rendered pose when fingers join or leave. The
      // remaining finger can pan immediately but can never place a target.
      if (count !== points.length) {
        count = points.length;
        from = to;
        camera = current;
        tap = false;
        return;
      }
      // At contact the axis is undefined. Hold the view until the pair separates.
      if (count > 2 || (count === 2 && to.gap < 12)) return;
      if (count === 2 && from.gap < 12) {
        from = to;
        return;
      }
      if (count === 1 && Math.hypot(to.x - from.x, to.y - from.y) < 5 && current === camera) return;
      tap = false;
      current = drag(camera, from, to, height, flat, count === 2);
      return current;
    },
    isTap(end: Touch, elapsed: number) {
      return tap && isMapTap(from, end, elapsed);
    },
  };
}
