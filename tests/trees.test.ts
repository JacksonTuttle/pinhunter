import assert from 'node:assert/strict';
import { test } from 'node:test';
import woodland from '../assets/course/woodland.json' with { type: 'json' };
import { distanceToHole } from '../src/features/play/greenDistance.ts';
import { cards } from '../src/features/play/yardages.ts';
import { mapHoles, quarry, separation } from '../src/features/terrain/land.ts';
import { inside } from '../src/features/terrain/polygon.ts';
import {
  tree,
  treeTriangles,
  treeVertices,
  woodlandTree,
  woodlandTriangles,
  woodlandVertices,
} from '../src/features/terrain/trees.ts';

function build(x: number, z: number, height: number, model = tree) {
  const vertices: [number, number, number, number, number, number][] = [];
  const faces: [number, number, number][] = [];
  const radius = model(
    (...vertex) => vertices.push(vertex) - 1,
    (a, b, c) => faces.push([a, b, c]),
    x,
    31,
    z,
    height,
  );
  return { vertices, faces, radius };
}

test('branches and crowns fit the mesh budget and retain their mapped root and height', () => {
  for (const h of [4, 12, 25]) {
    const { vertices, faces, radius } = build(150, 282, h);
    assert.equal(vertices.length, treeVertices);
    assert.equal(faces.length, treeTriangles);
    assert.ok(radius > 0 && radius < 9);
    assert.equal(Math.max(...vertices.map((v) => v[1])), 31 + h);
    for (const face of faces) {
      assert.equal(new Set(face).size, 3);
      const tags = face.map((index) => Math.floor(vertices[index]![3]));
      assert.equal(new Set(tags).size, 1);
    }
    for (const vertex of vertices) {
      assert.ok(vertex.every(Number.isFinite));
      const [, , , tag, x, z] = vertex;
      assert.deepEqual([x, z], [150, 282]);
      assert.ok(tag > 5 && tag < 6.5);
      if (tag >= 6) continue;
      // Match the Float32 attribute and the vertex shader's normal unpacking.
      const code = Math.floor((Math.fround(tag) - 5) * 32768);
      const normal = [1024, 32, 1].map((scale) => (Math.floor(code / scale) % 32) / 15.5 - 1);
      assert.ok(Math.abs(Math.hypot(...normal) - 1) < 0.06);
    }
  }
});

test('dense forest crowns share the root and lighting tags with a bounded triangle count', () => {
  const { vertices, faces } = build(112, 42, 19, woodlandTree);
  assert.equal(vertices.length, woodlandVertices);
  assert.equal(faces.length, woodlandTriangles);
  assert.ok(woodlandTriangles < treeTriangles / 2);
  for (const [x, y, z, tag, u, v] of vertices) {
    assert.ok([x, y, z, tag].every(Number.isFinite));
    assert.deepEqual([u, v], [112, 42]);
    assert.ok(tag > 5 && tag < 6.5);
  }
  for (const face of faces) {
    assert.equal(new Set(face).size, 3);
    assert.equal(new Set(face.map((i) => Math.floor(vertices[i]![3]))).size, 1);
  }
});

test('bundled forest stands avoid greens, sand and tee positions and keep lidar courses unchanged', () => {
  const packs: Record<number, string> = woodland;
  for (const card of cards) {
    const holes = mapHoles(card);
    const { land } = holes[0]!;
    const code = packs[land.id];
    if (!land.scenery) {
      assert.equal(code, undefined);
      continue;
    }
    assert.ok(code && code.length % 5 === 0);
    assert.ok(code.length / 5 <= 10000);
    const heights = new Set<number>();
    for (const value of code.match(/.{5}/g)!) {
      const x = (parseInt(value.slice(0, 2), 36) * land.area.width) / 1295;
      const z = (parseInt(value.slice(2, 4), 36) * land.area.depth) / 1295;
      const p = { x, z };
      const height = parseInt(value[4]!, 36);
      heights.add(height);
      assert.ok(height >= 10 && height <= 21);
      assert.ok(land.bunkerEdge(p) < -1);
      for (const hole of holes) {
        assert.ok(separation(hole.tee, p) >= 11);
        assert.ok(distanceToHole(p, hole) >= 11);
        assert.ok(!inside(p, hole.boundary));
      }
    }
    if (land === quarry) assert.ok(code.length / 5 > 5000 && heights.size > 6);
  }
});

test('the same tree keeps its shape across rebuilds while neighbouring crowns vary', () => {
  const first = build(105, 125, 13);
  const other = build(106, 125, 13);
  assert.notEqual(first.radius, other.radius);
  assert.deepEqual(build(105, 125, 13), first);
});
