import { eagle, clamp } from './land.ts';
import { buildings as eagleBuildings } from './buildings.ts';
import { crowns } from './relief.ts';

// One draw call for ground, estimated roofs and vegetation.
export function terrain(land = eagle) {
  const { area, gridSize, heightAt } = land;
  const buildings = land === eagle ? eagleBuildings : [];
  const n = gridSize;
  let vertexCount = n * n;
  const roofCorners = buildings.reduce((count, [, pts]) => count + pts.length / 2, 0);
  const roofIndices = buildings.reduce((count, [, , faces]) => count + faces.length, 0);
  const trees = land === eagle ? crowns.join('') : '';
  const treeCount = trees.length / 5;
  const sides = 7;
  const vertices = new Float32Array(
    (vertexCount + roofCorners * 5 + treeCount * (sides * 4 + 2 + 6)) * 6,
  );
  const indices = new Uint32Array(
    (n - 1) ** 2 * 6 + roofCorners * 6 + roofIndices + treeCount * (sides * 8 + 6) * 3,
  );
  let index = 0;
  function quad(a: number, b: number, c: number, d: number) {
    indices[index++] = a;
    indices[index++] = c;
    indices[index++] = b;
    indices[index++] = b;
    indices[index++] = c;
    indices[index++] = d;
  }
  function vertex(id: number, u: number, v: number, up: number, light: number) {
    const x = u * area.width,
      z = v * area.depth,
      offset = id * 6;
    vertices[offset] = x;
    vertices[offset + 1] = heightAt({ x, z }) + up;
    vertices[offset + 2] = z;
    vertices[offset + 3] = u;
    vertices[offset + 4] = v;
    vertices[offset + 5] = light;
  }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1),
        v = j / (n - 1),
        x = u * area.width,
        z = v * area.depth;
      const slope = heightAt({ x: x + 5, z: z + 5 }) - heightAt({ x: x - 5, z: z - 5 });
      const k = j * n + i;
      vertex(k, u, v, 0, clamp(1 + slope * 0.084, 0.7, 1.23));
      if (i < n - 1 && j < n - 1) quad(k, k + 1, k + n, k + n + 1);
    }
  // Negative U encodes vertex color for surfaces without imagery.
  function colored(x: number, y: number, z: number, r: number, g: number, b: number) {
    const id = vertexCount++;
    const offset = id * 6;
    vertices[offset] = x;
    vertices[offset + 1] = y;
    vertices[offset + 2] = z;
    vertices[offset + 3] = -r;
    vertices[offset + 4] = g;
    vertices[offset + 5] = b;
    return id;
  }
  function tri(a: number, b: number, c: number) {
    indices[index++] = a;
    indices[index++] = b;
    indices[index++] = c;
  }
  for (const [height, points, faces] of buildings) {
    const start = vertexCount;
    const roof = heightAt({ x: points[0]!, z: points[1]! }) + height;
    for (let i = 0; i < points.length; i += 2) {
      const x = points[i]!,
        z = points[i + 1]!;
      vertex(vertexCount++, x / area.width, z / area.depth, roof - heightAt({ x, z }), 0.93);
    }
    for (const id of faces) indices[index++] = start + id;
    for (let i = 0; i < points.length; i += 2) {
      const next = (i + 2) % points.length;
      const x = points[i]!,
        z = points[i + 1]!,
        x2 = points[next]!,
        z2 = points[next + 1]!;
      const light = 0.34 + 0.27 * Math.abs(Math.sin(Math.atan2(z2 - z, x2 - x) + 0.65));
      const wall = vertexCount;
      for (const [px, pz] of [
        [x, z],
        [x2, z2],
      ] as const) {
        colored(px, heightAt({ x: px, z: pz }) - 1, pz, 0.25, 0.24, 0.21);
        colored(px, roof, pz, light, light * 0.97, light * 0.85);
      }
      quad(wall, wall + 1, wall + 2, wall + 3);
    }
  }
  // Low-poly, shaded canopies from the peaks of the lidar surface.
  for (let i = 0; i < trees.length; i += 5) {
    const x = (parseInt(trees.slice(i, i + 2), 36) * area.width) / 672;
    const z = (parseInt(trees.slice(i + 2, i + 4), 36) * area.depth) / 611;
    const h = parseInt(trees[i + 4]!, 36);
    const y = heightAt({ x, z });
    const phase = i * 1.71;
    const radius = Math.min(5.4, h * 0.45) * (0.92 + 0.15 * Math.sin(phase));
    const bark = vertexCount;
    for (let j = 0; j < 3; j++) {
      const dx = 0.2 * Math.sin(j * 2.094),
        dz = 0.2 * Math.cos(j * 2.094);
      colored(x + dx, y - 0.4, z + dz, 0.17, 0.15, 0.09);
      colored(x + dx, y + h * 0.49, z + dz, 0.29, 0.24, 0.11);
      const p = bark + 2 * j,
        q = bark + ((2 * j + 2) % 6);
      quad(p, q, p + 1, q + 1);
    }
    const base = colored(x, y + 0.16 * h, z, 0.05, 0.13, 0.06);
    const green = 0.335 + 0.045 * Math.sin(i * 0.547);
    for (let row = 0; row < 4; row++) {
      const rise = [0.27, 0.5, 0.75, 0.91][row]!;
      const spread = [0.65, 1, 0.83, 0.5][row]!;
      for (let j = 0; j < sides; j++) {
        const a = phase + (Math.PI * 2 * (j + 0.18 * row)) / sides;
        const light = clamp(
          0.37 +
            rise * 0.97 +
            (Math.sin(a) - Math.cos(a)) * 0.32 +
            0.13 * Math.sin(j * 17 + phase + row),
          0.35,
          1.64,
        );
        const scale = radius * spread * (1 + 0.16 * Math.cos(a * 5 + phase));
        const p = colored(
          x + scale * Math.sin(a),
          y + h * (rise + 0.054 * Math.cos(j * 23 + row + phase)),
          z + scale * Math.cos(a),
          green * 0.62 * light * light,
          green * light,
          0.12 * light,
        );
        const q = j === sides - 1 ? p - sides + 1 : p + 1;
        if (row === 0) tri(base, p, q);
        else quad(p - sides, q - sides, p, q);
      }
    }
    const peak = colored(x + radius * 0.14, y + h, z, green * 1.2, green * 1.45, 0.16);
    for (let j = 0; j < sides; j++) tri(peak, peak - sides + j, peak - sides + ((j + 1) % sides));
  }
  return { vertices, indices };
}
