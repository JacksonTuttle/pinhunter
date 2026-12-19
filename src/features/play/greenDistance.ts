import { clamp, localPoint, separation, type Ground, type MappedHole } from '../terrain/land.ts';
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

// Local WGS84 east/north scale compensates for rounded map dimensions.
function groundDistance(a: Ground, b: Ground, hole: MappedHole) {
  const { area } = hole.land;
  const rad = Math.PI / 180;
  const latitude = (area.north - ((a.z + b.z) * 0.5 * area.latitude) / area.depth) * rad;
  const e2 = 0.00669437999014;
  const w = Math.sqrt(1 - e2 * Math.sin(latitude) ** 2);
  const east =
    (((a.x - b.x) / area.width) * area.longitude * rad * Math.cos(latitude) * 6378137) / w;
  const north = (((a.z - b.z) / area.depth) * area.latitude * rad * 6378137 * (1 - e2)) / w ** 3;
  return Math.hypot(east, north);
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
  const edges = greenEdges(position, hole.pin, hole.boundary, hole.bearing);
  if (!edges) return { status: 'unmapped' } as const;
  const yards = (p: Ground) => Math.round(groundDistance(position, p, hole) * yardsPerMeter);
  return {
    status: 'ready',
    position,
    edges,
    accuracy,
    errorYards: Math.ceil(accuracy * yardsPerMeter),
    front: edges.onGreen ? 0 : yards(edges.front),
    center: yards(hole.pin),
    back: yards(edges.back),
  } as const;
}
export type GreenReading = ReturnType<typeof greenReading>;
