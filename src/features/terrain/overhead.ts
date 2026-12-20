import type { Point } from '../play/geometry.ts';
import { toGround, toDemo, type Ground, type MappedHole } from './land.ts';

// Rigid, north-up photo rotated into tee-up play. Fit the whole dogleg between the controls.
export function overhead(
  hole: MappedHole,
  width: number,
  height: number,
  top: number,
  extent?: Ground[],
) {
  const { area } = hole.land,
    cos = Math.cos(hole.bearing),
    sin = Math.sin(hole.bearing);
  const rotate = ({ x, z }: Ground) => ({ x: x * cos + z * sin, y: z * cos - x * sin });
  const path = (extent ?? hole.path).map(rotate);
  const xs = path.map((p) => p.x),
    ys = path.map((p) => p.y);
  const left = Math.min(...xs),
    right = Math.max(...xs),
    start = Math.max(...ys),
    end = Math.min(...ys);
  const upper = Math.min(height * 0.34, Math.max(top + 103, height * 0.18)),
    lower = height - Math.min(height * 0.23, 94);
  const scale = Math.min(
    (lower - upper) / Math.max(1, start - end),
    extent ? width / 68 : Infinity,
    Math.max(1, width - 122) / Math.max(1, right - left),
  );
  const dx = (width - (left + right) * scale) / 2,
    dy = (upper + lower - (start + end) * scale) / 2;
  function project(p: Ground) {
    const rotated = rotate(p);
    return { x: dx + rotated.x * scale, y: dy + rotated.y * scale, visible: true };
  }
  function pick(p: Point) {
    const x = (p.x - dx) / scale,
      y = (p.y - dy) / scale;
    return { x: x * cos - y * sin, z: y * cos + x * sin };
  }
  const center = project({ x: area.width / 2, z: area.depth / 2 });
  return {
    project,
    pick,
    scale,
    center,
    angle: -hole.bearing,
    width: area.width * scale,
    height: area.depth * scale,
  };
}
export function aimingMap(
  hole: MappedHole,
  width: number,
  height: number,
  top: number,
  yards: number,
  beyond = 0,
) {
  // Leave room to drag the ring behind even a short par three, clear of the header.
  const extent = beyond
    ? [...hole.path, toGround(hole, { x: 0, y: yards + beyond }, yards)]
    : undefined;
  const frame = overhead(hole, width, height, top, extent);
  return {
    frame,
    across: frame.scale * 0.9144,
    project: (p: Point) => frame.project(toGround(hole, p, yards)),
    unproject: (p: Point) => toDemo(hole, frame.pick(p), yards, beyond),
  };
}
