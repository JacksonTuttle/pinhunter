import data from '../../../assets/course/relief.json' with { type: 'json' };
import type { Ground } from './land.ts';

type Pack = { grid: number; steps: number; cells: string };
const packs: Record<number, Pack> = data;
const digits = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
const decode = new Uint8Array(128);
for (let i = 0; i < digits.length; i++) decode[digits.charCodeAt(i)] = i;

// The builder stores signed 2 cm adjustments relative to the original triangles.
// Index only coarse cell locations at launch. Keep the fine grid packed until use.
export function courseRelief(id: number, area: { width: number; depth: number }, grid: number) {
  const pack = packs[id];
  if (!pack || pack.grid !== grid) return;
  const { steps, cells } = pack;
  const stride = steps + 1;
  const span = 3 + stride * stride;
  const keys = new Uint16Array(cells.length / span);
  const starts = new Uint32Array(grid * grid);
  const digit = (index: number) => decode[cells.charCodeAt(index)]!;
  for (let i = 0; i < cells.length; i += span) {
    const key = digit(i) * 4096 + digit(i + 1) * 64 + digit(i + 2);
    keys[i / span] = key;
    starts[key] = i + 3;
  }
  // Picking, flag projection and the renderer use the same triangle diagonal.
  function offset({ x, z }: Ground) {
    const u = (x * grid) / area.width,
      v = (z * grid) / area.depth;
    if (u < 0 || v < 0 || u >= grid || v >= grid) return 0;
    const col = Math.floor(u),
      row = Math.floor(v);
    const start = starts[row * grid + col];
    if (!start) return 0;
    const a = (u - col) * steps,
      b = (v - row) * steps;
    const i = Math.floor(a),
      j = Math.floor(b);
    const p = start + i + j * stride;
    const dx = a - i,
      dz = b - j;
    const right = digit(p + 1),
      bottom = digit(p + stride);
    const value =
      dx + dz <= 1
        ? (1 - dx - dz) * digit(p) + dx * right + dz * bottom
        : (dx + dz - 1) * digit(p + stride + 1) + (1 - dz) * right + (1 - dx) * bottom;
    return (value - 32) * 0.02;
  }
  return { steps, keys, starts, offset };
}
