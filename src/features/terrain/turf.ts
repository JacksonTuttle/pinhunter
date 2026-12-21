import lines from '../../../assets/course/cartPaths.json' with { type: 'json' };
import data from '../../../assets/course/turf.json' with { type: 'json' };
import type { Ground, Land } from './land.ts';

// Course-local turf and cart lines from tools/course_turf.py and tools/course_paths.py.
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
const cartPacks: Record<number, string[]> = lines;
const alphabet = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
const digit = (letter: string) => alphabet.indexOf(letter);

type Extent = { width: number; depth: number };

function unpack(line: string, area: Extent, offset = 0) {
  const coordinate = (i: number) => (64 * digit(line[i]!) + digit(line[i + 1]!)) / 4095;
  const points: Ground[] = [];
  for (let i = offset; i < line.length; i += 4)
    points.push({ x: coordinate(i) * area.width, z: coordinate(i + 2) * area.depth });
  return points;
}

// Cart lines have the same encoding as turf rings, with a width prefix in
// decimetres. Keep lines open so disconnected segments never get joined.
export function cartPaths(id: number, area: Extent) {
  return (cartPacks[id] ?? []).map((line) => ({
    width: digit(line[0]!) / 10,
    points: unpack(line, area, 1),
  }));
}

export function turfRings({ turf, area }: Land, layer: 'fairway' | 'short' | 'omit') {
  return (turf?.[layer] ?? []).map((ring) => unpack(ring, area));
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
  return { turf, paths: cartPaths(id, area), cells, steps, surfaceAt, bunkerEdge };
}

// Rasterize rings once per renderer. Even-odd filling leaves interior holes
// intact. RGB stores short grass, rough and tall grass coverage independently.
// Reserve alpha for tree shade, including on land with no mapped cuts.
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
    paint(turf.fringe, 0x0000ff00);
    paint(turf.long, 0x00ff0000);
    paint(turf.fairway, 0x00000090);
    paint(turf.short, 0x000000ff);
    paint(turf.omit, 0);
  }
  return new Uint8Array(pixels.buffer);
}

// Stamp each open segment in metres. The closest segment wins at bends and
// junctions. One channel is enough for a softly antialiased path over the DEM.
export function pathTexture(
  { paths, area }: { paths: Land['paths']; area: Extent },
  size: number,
  mask: Uint8Array,
) {
  if (!paths.length) return;
  const coverage = new Uint8Array(size * size);
  const sx = size / area.width,
    sz = size / area.depth;
  const feather = Math.max(1 / sx, 1 / sz);
  for (const { width, points } of paths) {
    const radius = width / 2;
    const pad = radius + feather;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!,
        b = points[i]!;
      const dx = b.x - a.x,
        dz = b.z - a.z;
      const squared = dx * dx + dz * dz;
      if (!squared) continue;
      const left = Math.max(0, Math.floor((Math.min(a.x, b.x) - pad) * sx));
      const right = Math.min(size, Math.ceil((Math.max(a.x, b.x) + pad) * sx));
      const top = Math.max(0, Math.floor((Math.min(a.z, b.z) - pad) * sz));
      const bottom = Math.min(size, Math.ceil((Math.max(a.z, b.z) + pad) * sz));
      for (let j = top; j < bottom; j++) {
        const z = (j + 0.5) / sz - a.z;
        for (let k = left; k < right; k++) {
          const x = (k + 0.5) / sx - a.x;
          const t = Math.min(1, Math.max(0, (x * dx + z * dz) / squared));
          const distance = Math.sqrt((x - t * dx) ** 2 + (z - t * dz) ** 2);
          const edge = radius - distance;
          if (edge < -feather) continue;
          const index = j * size + k;
          const alpha = Math.round(255 * Math.min(1, Math.max(0, 0.5 + edge / (1.5 * feather))));
          if (alpha > coverage[index]!) coverage[index] = alpha;
          // Clear only tall grass near the pavement before placing stems.
          if (edge >= -0.4) mask[index * 4 + 2] = 0;
        }
      }
    }
  }
  return coverage;
}

// Stamp one soft contact patch and a projected crown per tree at mesh creation.
// Work in metres so the light falls in the same direction on rectangular maps.
// Taking the stronger shadow keeps overlapping crowns from turning woods black.
export function canopyShade(
  mask: Uint8Array,
  size: number,
  area: { width: number; depth: number },
) {
  const sx = size / area.width,
    sz = size / area.depth;
  function patch(x: number, z: number, rx: number, rz: number, strength: number) {
    const cx = x * sx - 0.5,
      cz = z * sz - 0.5;
    const w = Math.max(1, rx * sx),
      h = Math.max(1, rz * sz);
    const left = Math.max(0, Math.ceil(cx - w)),
      right = Math.min(size - 1, Math.floor(cx + w));
    const top = Math.max(0, Math.ceil(cz - h)),
      bottom = Math.min(size - 1, Math.floor(cz + h));
    for (let j = top; j <= bottom; j++) {
      const dz = (j - cz) / h;
      for (let i = left; i <= right; i++) {
        const dx = (i - cx) / w;
        const falloff = 1 - dx * dx - dz * dz;
        if (falloff <= 0) continue;
        const index = (j * size + i) * 4 + 3;
        mask[index] = Math.max(mask[index]!, strength * smooth(falloff * 1.35));
      }
    }
  }
  return (x: number, z: number, height: number, radius: number) => {
    patch(x, z, radius, radius, 172);
    patch(x + height * 0.38, z + height * 0.25, radius * 1.35, radius * 1.2, 255);
  };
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
