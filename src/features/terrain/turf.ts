import data from '../../../assets/course/turf.json' with { type: 'json' };
import type { Ground, Land } from './land.ts';

// Course-local polygons and fine bunker cells built by tools/course_turf.py.
interface Turf {
  fringe: string[];
  long: string[];
  fairway: string[];
  short: string[];
  omit: string[];
  steps: number;
  cuts: string;
}
const packs: Record<number, Turf> = data;
const alphabet = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
const digit = (letter: string) => alphabet.indexOf(letter);

// Invert pack_rings in tools/course_turf.py without allocating a renderer or texture.
export function turfRings({ turf, area }: Land, layer: 'fairway' | 'short' | 'omit') {
  return (turf?.[layer] ?? []).map((ring) => {
    const coordinate = (i: number) => (64 * digit(ring[i]!) + digit(ring[i + 1]!)) / 4095;
    const points: Ground[] = [];
    for (let i = 0; i < ring.length; i += 4)
      points.push({ x: coordinate(i) * area.width, z: coordinate(i + 2) * area.depth });
    return points;
  });
}
const smooth = (x: number) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};

// A gently raised grass lip and a rounded bowl inside the edge. These are
// visual offsets in metres, never part of an elevation or distance reading.
export function relief(edge: number) {
  return 0.22 * smooth((edge + 1.5) / 1.25) - 1.32 * smooth((edge + 0.34) / 3.1);
}

export function playingSurface(
  id: number,
  area: { width: number; depth: number },
  grid: number,
  heightAt: (p: Ground) => number,
) {
  const turf = packs[id];
  const cells = new Map<number, Float32Array>();
  const steps = turf?.steps ?? 1;
  const size = steps + 1;
  const cuts = turf?.cuts ?? '';
  for (let i = 0; i < cuts.length; i += 3 + size * size) {
    const key = digit(cuts[i]!) * 4096 + digit(cuts[i + 1]!) * 64 + digit(cuts[i + 2]!);
    const distances = new Float32Array(size * size);
    for (let k = 0; k < distances.length; k++) distances[k] = (digit(cuts[i + 3 + k]!) - 16) / 10;
    cells.set(key, distances);
  }
  // Sample the same fine triangles for relief and signed distance to mapped sand.
  function sample(p: Ground, value: (edge: number) => number, outside: number) {
    if (!cells.size) return outside;
    const u = (p.x * grid) / area.width,
      v = (p.z * grid) / area.depth;
    if (u < 0 || v < 0 || u >= grid || v >= grid) return outside;
    const i = Math.floor(u),
      j = Math.floor(v);
    const tile = cells.get(i + j * grid);
    if (!tile) return outside;
    const x = (u - i) * steps,
      z = (v - j) * steps;
    const a = Math.floor(x),
      b = Math.floor(z),
      k = b * size + a;
    const fx = x - a,
      fz = z - b;
    const left = value(tile[k + 1]!),
      right = value(tile[k + size]!);
    if (fx + fz <= 1) return (1 - fx - fz) * value(tile[k]!) + fx * left + fz * right;
    return (fx + fz - 1) * value(tile[k + size + 1]!) + (1 - fz) * left + (1 - fx) * right;
  }
  const surfaceAt = (p: Ground) => heightAt(p) + sample(p, relief, 0);
  const bunkerEdge = (p: Ground) => sample(p, (edge) => edge, -Infinity);
  return { turf, cells, steps, surfaceAt, bunkerEdge };
}

// Rasterize rings once per renderer. Even-odd filling leaves interior holes
// intact. RGB stores short grass, rough and tall grass coverage independently.
export function turfTexture(turf: Turf | undefined, size: number) {
  const pixels = new Uint32Array(size * size);
  function paint(rings: string[], color: number) {
    const rows: number[][] = [];
    const scale = size / 4095;
    for (const ring of rings) {
      let u = 0,
        v = 0;
      for (let i = 0; i <= ring.length; i += 4) {
        const k = i % ring.length;
        const x = scale * (64 * digit(ring[k]!) + digit(ring[k + 1]!));
        const y = scale * (64 * digit(ring[k + 2]!) + digit(ring[k + 3]!));
        if (i) {
          const limit = Math.max(y, v) - 0.5;
          for (let j = Math.ceil(Math.min(y, v) - 0.5); j < limit; j++) {
            (rows[j] ??= []).push(u + ((x - u) * (j + 0.5 - v)) / (y - v));
          }
        }
        u = x;
        v = y;
      }
    }
    rows.forEach((row, y) => {
      row.sort((a, b) => a - b);
      for (let i = 0; i < row.length - 1; i += 2)
        pixels.fill(
          color,
          y * size + Math.ceil(row[i]! - 0.5),
          y * size + Math.ceil(row[i + 1]! - 0.5),
        );
    });
  }
  if (turf) {
    // RGBA bytes, little-endian on iPhone and supported browsers.
    paint(turf.fringe, 0xff00ff00);
    paint(turf.long, 0xffff0000);
    paint(turf.fairway, 0xff000090);
    paint(turf.short, 0xff0000ff);
    paint(turf.omit, 0);
  }
  return new Uint8Array(pixels.buffer);
}

// Space stems throughout the tall patches. Cap geometry independently of the
// property's size. Sampling row offsets keeps large areas from filling the budget first.
export function grassRoots(mask: Uint8Array, limit: number) {
  let total = 0;
  for (let i = 2; i < mask.length; i += 4) if (mask[i]) total++;
  const roots = new Uint32Array(Math.min(total, limit));
  let count = 0,
    balance = 0;
  for (let i = 2; i < mask.length; i += 4) {
    if (!mask[i]) continue;
    balance += roots.length;
    if (balance >= total) {
      roots[count++] = i >> 2;
      balance -= total;
    }
  }
  return roots;
}
