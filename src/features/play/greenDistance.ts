import { mapYards } from '../terrain/measure.ts';
import {
  clamp,
  localPoint,
  separation,
  toGround,
  type Ground,
  type MappedHole,
} from '../terrain/land.ts';
import { distance, type Point } from './geometry.ts';
import type { Coordinates } from '../courses/catalog.ts';

export interface Fix extends Coordinates {
  accuracy: number | null;
  timestamp: number;
}

export const maxAgeMs = 15_000;
export const maxErrorMeters = 10;
const yardsPerMeter = 1 / 0.9144;

function distanceToHole(position: Ground, hole: MappedHole) {
  let closest = Infinity;
  for (let i = 1; i < hole.path.length; i++) {
    const a = hole.path[i - 1]!,
      b = hole.path[i]!,
      dx = b.x - a.x,
      dz = b.z - a.z;
    const fraction = clamp(
      ((position.x - a.x) * dx + (position.z - a.z) * dz) / (dx * dx + dz * dz || 1),
      0,
      1,
    );
    closest = Math.min(
      closest,
      Math.hypot(position.x - a.x - dx * fraction, position.z - a.z - dz * fraction),
    );
  }
  return closest;
}

// Intersect the player's center line with the green polygon. For a concave green,
// use the edges of the section containing its center. The reported front stops at zero.
export function greenEdges(
  player: Ground,
  center: Ground,
  boundary: readonly Ground[],
  bearing: number,
) {
  const distance = separation(player, center);
  const dx = distance > 1e-6 ? (center.x - player.x) / distance : Math.sin(bearing);
  const dz = distance > 1e-6 ? (center.z - player.z) / distance : -Math.cos(bearing);
  const side = (p: Ground) => (p.z - center.z) * dx - (p.x - center.x) * dz;
  let near = -Infinity,
    far = Infinity;
  for (let i = 0; i < boundary.length; i++) {
    const a = boundary[i]!,
      b = boundary[(i + 1) % boundary.length]!;
    const start = side(a),
      end = side(b);
    if (start > 0 === end > 0) continue;
    const t = start / (start - end);
    const along = (a.x - center.x + (b.x - a.x) * t) * dx + (a.z - center.z + (b.z - a.z) * t) * dz;
    if (along < 0) near = Math.max(near, along);
    else far = Math.min(far, along);
  }
  if (!Number.isFinite(near) || !Number.isFinite(far)) return null;
  const edge = (offset: number) => ({ x: center.x + offset * dx, z: center.z + offset * dz });
  return { front: edge(near), back: edge(far), onGreen: distance + near <= 0 };
}

export interface GreenYards {
  center: number;
  front?: number;
  back?: number;
}

export function mappedGreen(hole: MappedHole, from: Ground) {
  const edges = greenEdges(from, hole.pin, hole.boundary, hole.bearing);
  const yards = (p: Ground) => Math.round(mapYards(from, p, hole));
  return {
    edges,
    center: yards(hole.pin),
    front: edges ? (edges.onGreen ? 0 : yards(edges.front)) : undefined,
    back: edges ? yards(edges.back) : undefined,
  };
}

// Check the landing point, independent of the ball, camera and drawn carry ellipse.
// Original practice rounds only have a center point, without a matching outline.
export function targetOnGreen(hole: MappedHole | undefined, target: Point, yards: number) {
  if (target.x === 0 && target.y === yards) return true;
  if (!hole) return false;
  const point = toGround(hole, target, yards);
  return greenEdges(point, hole.pin, hole.boundary, hole.bearing)?.onGreen ?? false;
}

// On a par 5 the second shot starts as a layup. A tap on the putting
// surface or flag can replace it. A second flag tap goes back to inspection.
export function greenTapAction(par: number, completed: number, target: Point, yards: number) {
  if (par !== 5 || completed !== 1) return 'place';
  return target.x === 0 && target.y === yards ? 'inspect' : 'center';
}

// The simulated ball uses scorecard yards. Borrow only the green's depth along
// the approach, never the mapped tee distance or the planned landing point.
export function demoGreen(hole: MappedHole, ball: Point, yards: number): GreenYards {
  const direct = distance(ball, { x: 0, y: yards });
  const center = Math.round(direct);
  const edges = greenEdges(toGround(hole, ball, yards), hole.pin, hole.boundary, hole.bearing);
  if (!edges) return { center };
  return {
    center,
    front: Math.max(0, Math.round(direct - mapYards(edges.front, hole.pin, hole))),
    back: Math.round(direct + mapYards(edges.back, hole.pin, hole)),
  };
}

export function greenReading(hole: MappedHole, fix: Fix, now: number) {
  const { latitude, longitude, accuracy, timestamp } = fix;
  if (!Number.isFinite(timestamp) || timestamp > now || now - timestamp >= maxAgeMs)
    return { status: 'stale' } as const;
  if (
    accuracy === null ||
    !Number.isFinite(accuracy) ||
    accuracy <= 0 ||
    accuracy > maxErrorMeters ||
    !Number.isFinite(latitude) ||
    Math.abs(latitude) > 90 ||
    !Number.isFinite(longitude) ||
    Math.abs(longitude) > 180
  )
    return { status: 'weak' } as const;
  const position = localPoint(hole.land, longitude, latitude);
  if (distanceToHole(position, hole) > 100) return { status: 'away' } as const;
  const { edges, front, center, back } = mappedGreen(hole, position);
  if (!edges || front === undefined || back === undefined) return { status: 'unmapped' } as const;
  return {
    status: 'ready',
    position,
    timestamp,
    edges,
    accuracy,
    errorYards: Math.ceil(accuracy * yardsPerMeter),
    front,
    center,
    back,
  } as const;
}
export type GreenReading = ReturnType<typeof greenReading>;
