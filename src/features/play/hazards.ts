import { separation, type Ground, type MappedHole } from '../terrain/land.ts';
import { mapYards } from '../terrain/measure.ts';
import { mappedWater } from './shotHints.ts';

type Span = { near: number; far: number };
export type Hazard = {
  kind: 'Water' | 'Bunker';
  reach: number;
  clear: number | null;
  atTarget: boolean;
};

// Intersect the forward ray with the actual water triangles. Merge their
// shared seams, but preserve separate crossings (e.g. an island).
export function crossings(
  from: Ground,
  target: Ground,
  faces: readonly Ground[][],
  sand: (p: Ground) => number,
  yardsPerMeter: number,
): Hazard[] {
  const length = separation(from, target);
  if (!Number.isFinite(length) || length < 0.5) return [];
  const dx = (target.x - from.x) / length,
    dz = (target.z - from.z) / length;
  const side = (p: Ground) => (p.z - from.z) * dx - (p.x - from.x) * dz;
  const along = (p: Ground) => (p.x - from.x) * dx + (p.z - from.z) * dz;
  const pieces: Span[] = [];
  for (const face of faces) {
    let near = Infinity,
      far = -Infinity;
    for (let i = 0; i < face.length; i++) {
      const a = face[i]!,
        b = face[(i + 1) % face.length]!;
      const s = side(a),
        t = side(b);
      if (s > 0 === t > 0) continue;
      const value = along(a) + ((along(b) - along(a)) * s) / (s - t);
      near = Math.min(near, value);
      far = Math.max(far, value);
    }
    if (far > 0 && far > near) pieces.push({ near: Math.max(0, near), far });
  }
  const water: Span[] = [];
  for (const p of pieces.sort((a, b) => a.near - b.near)) {
    const last = water.at(-1);
    if (last && p.near <= last.far + 0.01) last.far = Math.max(last.far, p.far);
    else water.push(p);
  }
  const result: Hazard[] = [];
  function add(kind: Hazard['kind'], near: number, far: number) {
    if (near > length || far - near < 0.25) return;
    result.push({
      kind,
      reach: Math.floor(near * yardsPerMeter),
      clear: Number.isFinite(far) ? Math.ceil(far * yardsPerMeter) : null,
      atTarget: far >= length,
    });
  }
  for (const { near, far } of water) add('Water', near, far);
  // The bunker mask is a signed distance field. Only follow it beyond
  // the selected spot when that spot lies inside the sand.
  let start: number | undefined;
  for (let d = 0; d <= length + 100; d += 0.5) {
    if (d > length && start === undefined) break;
    if (sand({ x: from.x + dx * d, z: from.z + dz * d }) > 0) start ??= Math.max(0, d - 0.25);
    else if (start !== undefined) {
      add('Bunker', start, d - 0.25);
      start = undefined;
    }
  }
  if (start !== undefined) add('Bunker', start, Infinity);
  return result.sort((a, b) => a.reach - b.reach);
}

export function hazards(hole: MappedHole, from: Ground, to: Ground) {
  return crossings(
    from,
    to,
    mappedWater(hole.land),
    hole.land.bunkerEdge,
    mapYards(from, to, hole) / (separation(from, to) || 1),
  );
}
