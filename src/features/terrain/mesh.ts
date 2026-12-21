import { eagle, goodman, clamp } from './land.ts';
import { canopyShade, grassRoots, relief, turfTexture } from './turf.ts';
import { buildings as eagleBuildings } from './buildings.ts';
import { crowns } from './relief.ts';
import { goodmanBuildings, goodmanCrowns, taraBuildings, taraCrowns } from './neighborhoods.ts';
import { eagleWater, goodmanWater, taraWater } from './water.ts';

export function scenery(land: typeof eagle) {
  if (land.scenery) return land.scenery;
  if (land === eagle) return { buildings: eagleBuildings, crowns, water: eagleWater };
  if (land === goodman)
    return { buildings: goodmanBuildings, crowns: goodmanCrowns, water: goodmanWater };
  return { buildings: taraBuildings, crowns: taraCrowns, water: taraWater };
}

// One draw call for ground, water, estimated roofs and vegetation.
export function terrain(land = eagle) {
  const { area, gridSize, heightAt, cells, steps, detail, surfaceAt } = land;
  const { turf } = land;
  const hasGrass =
    turf && (turf.fringe.length || turf.long.length || turf.fairway.length || turf.short.length);
  const size = !hasGrass ? 512 : land.preview ? 1024 : 2048;
  const mask = turfTexture(land.turf, size);
  const roots = turf?.long.length ? grassRoots(mask, land.preview ? 4500 : 11000) : [];
  const { buildings, crowns: clusters, water } = scenery(land);
  const waterVertices = water.vertices.join('');
  const waterFaces = water.indices.join('');
  const n = gridSize;
  let vertexCount = n * n;
  const roofCorners = buildings.reduce((count, [, pts]) => count + pts.length / 2, 0);
  const roofIndices = buildings.reduce((count, [, , faces]) => count + faces.length, 0);
  const trees = clusters.join('');
  const treeCount = trees.length / 5;
  const sides = 7;
  const skySides = 4;
  const fineCells = detail?.keys.length ?? 0;
  const fineSteps = detail?.steps ?? 1;
  const vertices = new Float32Array(
    (vertexCount +
      skySides * 2 +
      fineCells * (fineSteps + 1) ** 2 +
      roots.length * 8 +
      cells.size * (steps + 1) ** 2 +
      waterVertices.length / 7 +
      roofCorners * 5 +
      roofIndices +
      treeCount * (sides * 4 + 2 + 6)) *
      6,
  );
  const indices = new Uint32Array(
    (n - 1) ** 2 * 6 +
      skySides * 6 +
      fineCells * (fineSteps ** 2 - 1) * 6 +
      roots.length * 12 +
      cells.size * (steps ** 2 - 1) * 6 +
      waterFaces.length / 3 +
      roofCorners * 6 +
      roofIndices * 4 +
      treeCount * (sides * 8 + 6) * 3,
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
  function vertex(id: number, u: number, v: number, y: number, light: number) {
    const x = u * area.width,
      z = v * area.depth,
      offset = id * 6;
    vertices[offset] = x;
    vertices[offset + 1] = y;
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
      // Oblique light brings out banks and hills without rescaling the ground.
      const dx = heightAt({ x: x + 5, z }) - heightAt({ x: x - 5, z });
      const dz = heightAt({ x, z: z + 5 }) - heightAt({ x, z: z - 5 });
      const k = j * n + i;
      vertex(k, u, v, heightAt({ x, z }), clamp(1 + dx * 0.15 + dz * 0.11, 0.59, 1.32));
      const key = i + j * (n - 1);
      if (i < n - 1 && j < n - 1 && !cells.has(key) && !detail?.starts[key])
        quad(k, k + 1, k + n, k + n + 1);
    }
  // Subdivide only the playable corridors. Share the fine vertices across
  // adjacent tiles, and light the slope using its actual spacing in metres.
  if (detail) {
    const grid = (n - 1) * fineSteps;
    const stride = grid + 1;
    const ids = new Uint32Array(stride * stride);
    const sx = area.width / grid,
      sz = area.depth / grid;
    function point(i: number, j: number) {
      const k = i + j * stride;
      if (ids[k]) return ids[k]!;
      const x = i * sx,
        z = j * sz;
      const dx = (surfaceAt({ x: x + sx, z }) - surfaceAt({ x: x - sx, z })) / (2 * sx);
      const dz = (surfaceAt({ x, z: z + sz }) - surfaceAt({ x, z: z - sz })) / (2 * sz);
      const id = vertexCount++;
      ids[k] = id;
      vertex(
        id,
        i / grid,
        j / grid,
        surfaceAt({ x, z }),
        clamp(1 + dx * 1.5 + dz * 1.1, 0.59, 1.32),
      );
      return id;
    }
    for (const key of detail.keys) {
      const x = (key % (n - 1)) * fineSteps;
      const z = Math.floor(key / (n - 1)) * fineSteps;
      for (let j = z; j < z + fineSteps; j++)
        for (let i = x; i < x + fineSteps; i++)
          quad(point(i, j), point(i + 1, j), point(i, j + 1), point(i + 1, j + 1));
    }
  }
  // The last three values encode a material and its local parameters. Keep
  // these tags in sync with the terrain shaders in render.ts.
  function material(x: number, y: number, z: number, tag: number, s: number, t: number) {
    const id = vertexCount++;
    const offset = id * 6;
    vertices[offset] = x;
    vertices[offset + 1] = y;
    vertices[offset + 2] = z;
    vertices[offset + 3] = -tag;
    vertices[offset + 4] = s;
    vertices[offset + 5] = t;
    return id;
  }
  function tri(a: number, b: number, c: number) {
    indices[index++] = a;
    indices[index++] = b;
    indices[index++] = c;
  }
  // Replace only cells touching a mapped bunker. The border rejoins the
  // original terrain and the subdivisions follow its diagonal exactly.
  for (const [key, distances] of cells) {
    const col = key % (n - 1),
      row = Math.floor(key / (n - 1));
    for (let j = 0; j <= steps; j++)
      for (let i = 0; i <= steps; i++) {
        const x = ((col + i / steps) * area.width) / (n - 1),
          z = ((row + j / steps) * area.depth) / (n - 1);
        const edge = distances[j * (steps + 1) + i]!;
        const dx = land.surfaceAt({ x: x + 0.6, z }) - land.surfaceAt({ x: x - 0.6, z });
        const dz = land.surfaceAt({ x, z: z + 0.6 }) - land.surfaceAt({ x, z: z - 0.6 });
        const k = material(
          x,
          heightAt({ x, z }) + relief(edge),
          z,
          7,
          edge,
          clamp(1 + dx * 0.6 + dz * 0.47, 0.49, 1.19),
        );
        if (i < steps && j < steps) quad(k, k + 1, k + steps + 1, k + steps + 2);
      }
  }
  // The water triangles are clipped to the same grid diagonals as the ground.
  // A small draw offset prevents z-fighting. Picking still uses the bare earth.
  const shore = vertexCount;
  for (let i = 0; i < waterVertices.length; i += 7) {
    const x = parseInt(waterVertices.slice(i, i + 3), 36) / 10;
    const z = parseInt(waterVertices.slice(i + 3, i + 6), 36) / 10;
    const shoreDistance = parseInt(waterVertices[i + 6]!, 36) / 6;
    material(x, heightAt({ x, z }) + 0.12, z, 2, shoreDistance, 0);
  }
  for (let i = 0; i < waterFaces.length; i += 3)
    indices[index++] = shore + parseInt(waterFaces.slice(i, i + 3), 36);
  for (const [height, points, faces] of buildings) {
    const start = vertexCount;
    let baseHeight = 0;
    for (let i = 0; i < points.length; i += 2)
      baseHeight += heightAt({ x: points[i]!, z: points[i + 1]! });
    const corners = points.length / 2;
    const pitch = height < 11 && corners <= 16 ? Math.min(2.2, height * 0.32) : 0;
    const roof = baseHeight / corners + height - pitch * 0.55;
    const tint = 0.5 + 0.5 * Math.sin(points[0]! * 4.7 + points[1]!);
    for (let i = 0; i < points.length; i += 2) {
      const x = points[i]!,
        z = points[i + 1]!;
      material(x, roof, z, 4, tint, 0.77);
    }
    // Raise shared interior edges of small roofs, leaving eaves level. The
    // midpoint of a shared edge is identical for both adjacent triangles.
    function mid(a: number, b: number) {
      const gap = Math.abs(a - b);
      const x = (points[2 * a]! + points[2 * b]!) / 2,
        z = (points[2 * a + 1]! + points[2 * b + 1]!) / 2;
      const rise = gap === 1 || gap === corners - 1 ? 0 : pitch;
      return material(x, roof + rise, z, 4, tint, rise ? 1.13 : 0.77);
    }
    for (let i = 0; i < faces.length; i += 3) {
      const a = faces[i]!,
        b = faces[i + 1]!,
        c = faces[i + 2]!;
      const ab = mid(a, b),
        bc = mid(b, c),
        ca = mid(c, a);
      tri(start + a, ab, ca);
      tri(start + b, bc, ab);
      tri(start + c, ca, bc);
      tri(ab, bc, ca);
    }
    for (let i = 0; i < points.length; i += 2) {
      const next = (i + 2) % points.length;
      const x = points[i]!,
        z = points[i + 1]!,
        x2 = points[next]!,
        z2 = points[next + 1]!;
      const light =
        0.4 + 0.29 * Math.abs(Math.sin(Math.atan2(z2 - z, x2 - x) + 0.65)) + 0.08 * tint;
      const wall = vertexCount;
      for (const [px, pz] of [
        [x, z],
        [x2, z2],
      ] as const) {
        const base = heightAt({ x: px, z: pz }) - 1;
        const along = Math.hypot(px - x, pz - z);
        material(px, base, pz, 3 + light, along, roof - base);
        material(px, roof, pz, 3 + light, along, 0);
      }
      quad(wall, wall + 1, wall + 2, wall + 3);
    }
  }
  // Canopy locations come from lidar or aerial classification depending on the course.
  // The last two attributes hold the shared root so a tree can be culled as
  // a unit at low angles. The fraction of tag 5 encodes height in the crown.
  const shade = canopyShade(mask, size, area);
  for (let i = 0; i < trees.length; i += 5) {
    const x = (parseInt(trees.slice(i, i + 2), 36) * area.width) / 672;
    const z = (parseInt(trees.slice(i + 2, i + 4), 36) * area.depth) / 611;
    const h = parseInt(trees[i + 4]!, 36);
    const y = surfaceAt({ x, z });
    const phase = i * 1.71;
    const habit = Math.sin(phase * 0.32);
    const radius = Math.min(6.3, h * 0.47) * (1 + 0.19 * habit);
    shade(x, z, h, radius);
    const trunk = clamp(h * 0.022, 0.12, 0.38);
    const bark = vertexCount;
    for (let j = 0; j < 3; j++) {
      const dx = trunk * Math.sin(j * 2.094),
        dz = trunk * Math.cos(j * 2.094);
      material(x + dx, y - 0.4, z + dz, 6.25, x, z);
      material(x + dx * 0.48, y + h * 0.54, z + dz * 0.48, 6.25, x, z);
      const p = bark + 2 * j,
        q = bark + ((2 * j + 2) % 6);
      quad(p, q, p + 1, q + 1);
    }
    const low = 0.22 + habit * 0.07;
    const base = material(x, y + low * h, z, 5.01, x, z);
    for (let row = 0; row < 4; row++) {
      const rise = [0.15, 0.4, 0.68, 0.87][row]!;
      const spread = [0.69, 1, 0.92, 0.59][row]!;
      for (let j = 0; j < sides; j++) {
        const a = phase + (Math.PI * 2 * (j + 0.38 * row)) / sides;
        const scale =
          radius * spread * (1 + 0.14 * Math.cos(a * 3 + phase) + 0.11 * Math.sin(a * 5 + row));
        const level = rise + 0.084 * Math.cos(j * 23 + row + phase);
        const p = material(
          x + scale * Math.sin(a),
          y + h * (low + level * (1 - low)),
          z + scale * Math.cos(a),
          5 + level,
          x,
          z,
        );
        const q = j === sides - 1 ? p - sides + 1 : p + 1;
        if (row === 0) tri(base, p, q);
        else quad(p - sides, q - sides, p, q);
      }
    }
    const peak = material(x + radius * 0.14, y + h, z, 5.99, x, z);
    for (let j = 0; j < sides; j++) tri(peak, peak - sides + j, peak - sides + ((j + 1) % sides));
  }
  // Two intersecting clusters per root give grass a silhouette from every
  // direction. The shader cuts fine individual blades from each cluster.
  for (const root of roots) {
    const angle = (root * 2.39996) % (2 * Math.PI);
    const spread = Math.sin(root * 0.38);
    const x = (((root % size) + 0.5 + 0.36 * Math.sin(angle)) * area.width) / size;
    const z = ((Math.floor(root / size) + 0.5 + 0.36 * Math.cos(angle)) * area.depth) / size;
    const radius = 1.34 + 0.32 * spread;
    const h = 0.76 + 0.22 * Math.sin(root * 0.07);
    for (const axis of [angle, angle + Math.PI / 2]) {
      const k = vertexCount;
      for (const side of [-1, 1]) {
        const px = x + side * radius * Math.sin(axis),
          pz = z + side * radius * Math.cos(axis);
        const ground = surfaceAt({ x: px, z: pz });
        material(px, ground - 0.1, pz, 8, side, 0);
        material(px + 0.12, ground + h, pz - 0.08, 8, side, 1);
      }
      quad(k, k + 1, k + 2, k + 3);
    }
  }
  // A narrow band around the camera covers the open sky at the lowest pitch.
  // Its four sides share corners and use the existing draw call.
  const sky = vertexCount;
  for (let i = 0; i < skySides; i++) {
    const x = i === 0 || i === 3 ? -1 : 1;
    const z = i < 2 ? -1 : 1;
    const p = material(x, -0.035, z, 9, 0, 0);
    material(x, 2.4, z, 9, 0, 0);
    const q = sky + ((i + 1) % skySides) * 2;
    quad(p, p + 1, q, q + 1);
  }
  return { vertices: vertices.subarray(0, vertexCount * 6), indices, mask, size };
}
