import { bounded, pan, type Camera } from './camera.ts';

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
