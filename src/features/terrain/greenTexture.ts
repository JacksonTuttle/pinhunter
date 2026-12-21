import type { Ground, Land } from './land.ts';
import { inside, nearestEdge } from './polygon.ts';

// One metre per texel covers even the largest mapped green. Smoothing the
// elevation field before tracing it removes triangle seams without adding
// invented ridges. Never use these display samples for yardages or GPS.
export const greenSpan = 64;
export const arrowSpacing = 4; // metres on the ground

export function greenTexture(
  land: Pick<Land, 'heightAt' | 'detail'>,
  pin: Ground,
  boundary: Ground[] = [],
) {
  const n = greenSpan;
  const heights = new Float32Array(n * n);
  const pixels = new Uint8Array(n * n * 4);
  const height = (p: Ground) => land.heightAt(p) + (land.detail?.offset(p) ?? 0);
  const center = height(pin);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const p = { x: pin.x + i + 0.5 - n / 2, z: pin.z + j + 0.5 - n / 2 };
      heights[i + j * n] = (height(p) - center) / 0.3048;
    }

  // Separable binomial filter with a one-metre standard deviation.
  const temp = new Float32Array(n * n);
  function smooth(a: Float32Array, i: number, stride: number) {
    return (
      (a[i - 2 * stride]! +
        4 * a[i - stride]! +
        6 * a[i]! +
        4 * a[i + stride]! +
        a[i + 2 * stride]!) /
      16
    );
  }
  for (let k = 2; k < n * n - 2; k++) temp[k] = smooth(heights, k, 1);
  for (let k = 2 * n; k < n * n - 2 * n; k++) heights[k] = smooth(temp, k, n);

  // Leave the unused border outside the 27 m mask. RG stores signed feet
  // in 1/1024 increments for linear filtering. B controls contour thickness.
  for (let j = 3; j < n - 3; j++)
    for (let i = 3; i < n - 3; i++) {
      const k = i + n * j;
      const level = Math.max(0, Math.min(65535, Math.round(32768 + heights[k]! * 1024)));
      // The negative gradient points downhill, in local east/south coordinates.
      const east = (heights[k - 1]! - heights[k + 1]!) / 2;
      const south = (heights[k - n]! - heights[k + n]!) / 2;
      const grade = Math.hypot(east, south);
      pixels[4 * k] = level >> 8;
      pixels[4 * k + 1] = level & 255;
      pixels[4 * k + 2] = Math.min(255, Math.round(grade * 255));
      // One bearing per cell, sampled at the texel center without interpolation.
      // Leave alpha at zero on grades under 0.5%, at the cup and near the fringe.
      if (i % arrowSpacing || j % arrowSpacing || grade * 0.3048 < 0.005) continue;
      const x = i + 0.5 - n / 2,
        z = j + 0.5 - n / 2;
      const p = { x: pin.x + x, z: pin.z + z };
      if (Math.hypot(x, z) < 3 || !inside(p, boundary) || nearestEdge(p, [boundary]).distance < 1.6)
        continue;
      pixels[4 * k + 3] = 128 + Math.round((Math.atan2(south, east) * 127) / Math.PI);
    }
  return pixels;
}
