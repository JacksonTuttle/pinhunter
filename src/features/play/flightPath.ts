import type { Point } from './geometry.ts';
import { deviation } from './forecast.ts';
import type { Direction } from './accuracy.ts';

type ScreenPoint = Point & { visible?: boolean };
export type Traces = { enabled: boolean; miss?: Direction };

// Work in screen coordinates for the illustration and east/south metres for terrain.
// Offsets are visual examples of a direction, never predictions of yards offline.
export function flightPath(
  from: Point,
  to: Point,
  project: (point: Point, arc: number, t: number) => ScreenPoint,
  miss?: Direction,
) {
  const dx = to.x - from.x,
    dy = to.y - from.y;
  const { side, depth } = deviation(miss);
  const span = Math.hypot(dx, dy);
  if (span < 0.01) return null;
  let path = '',
    connected = false;
  let end: ScreenPoint | undefined;
  for (let i = 0; i <= 36; i++) {
    const t = i / 36,
      arc = 4 * t * (1 - t);
    const along = t + depth * 0.13 * t * t;
    const across = side * 0.115 * t * t;
    const point = project(
      { x: from.x + dx * along - dy * across, y: from.y + dy * along + dx * across },
      arc,
      t,
    );
    if (point.visible === false || !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
      connected = false;
      continue;
    }
    path += (connected ? ' L' : ' M') + point.x + ' ' + point.y;
    if (i === 36) end = point;
    connected = true;
  }
  return { path, end };
}
