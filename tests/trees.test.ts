import assert from 'node:assert/strict';
import { test } from 'node:test';
import woodland from '../assets/course/woodland.json' with { type: 'json' };
import { distanceToHole } from '../src/features/play/greenDistance.ts';
import { cards } from '../src/features/play/yardages.ts';
import {
  type Land,
  siteHoles,
  quarry,
  river,
  separation,
  imageryCredit,
} from '../src/features/terrain/land.ts';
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

const packs: Record<number, { crowns: string; forest: string }> = woodland;

function decode(land: Land, code: string, columns: number, rows: number) {
  assert.match(code, /^(?:[0-9a-z]{5})*$/);
  return (code.match(/.{5}/g) ?? []).map((value) => ({
    x: (parseInt(value.slice(0, 2), 36) * land.area.width) / columns,
    z: (parseInt(value.slice(2, 4), 36) * land.area.depth) / rows,
    height: parseInt(value[4]!, 36),
  }));
}

test('both layers keep clear of every physical hole and avoid duplicate crowns', () => {
  for (const card of cards) {
    const holes = siteHoles(card);
    const { land } = holes[0]!;
    const pack = packs[land.id];
    if (!land.scenery) {
      assert.equal(pack, undefined);
      continue;
    }
    assert.ok(pack);
    const crowns = decode(land, pack.crowns, 672, 611);
    const forest = decode(land, pack.forest, 1295, 1295);
    assert.ok(crowns.length > 0 && forest.length <= 10000);
    assert.ok(crowns.length * treeVertices + forest.length * woodlandVertices <= 250000);
    for (const p of forest) {
      assert.ok(p.height >= 10 && p.height <= 21);
      assert.ok(!crowns.some((q) => (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < 36));
    }
    for (const p of [...crowns, ...forest]) {
      assert.ok(p.height >= 4 && p.height <= 25);
      assert.ok(land.bunkerEdge(p) < -1);
      for (const hole of holes) {
        assert.ok(separation(hole.tee, p) >= 11);
        assert.ok(distanceToHole(p, hole) >= 11);
        assert.ok(!inside(p, hole.boundary));
      }
    }
    if (land === quarry) {
      assert.ok(forest.length > 5000 && new Set(forest.map((p) => p.height)).size > 6);
    }
  }
});

test('River Wilds 1 keeps its open fairway, isolated right trees and creek canopy', () => {
  assert.equal(imageryCredit(river), 'USDA NAIP');
  const pack = packs[river.id]!;
  assert.equal(pack.forest, '');
  const crowns = decode(river, pack.crowns, 672, 611);
  // Local metres on the September 2025 photo. A dark strip beside the
  // path runs between the tee and creek. The scattered trees are east of it.
  assert.ok(!crowns.some(({ x, z }) => x > 445 && x < 508 && z > 450 && z < 550));
  for (const [x, z] of [
    [561, 477],
    [550, 505],
    [521, 543],
    [503, 581],
  ] as const) {
    const nearby = crowns.filter((p) => separation({ x, z }, p) < 6);
    assert.equal(nearby.length, 1);
    assert.ok(nearby[0]!.height <= 10);
  }
  assert.ok(crowns.filter(({ x, z }) => x > 556 && x < 640 && z > 310 && z < 370).length >= 12);
});

test('the same tree keeps its shape across rebuilds while neighbouring crowns vary', () => {
  const first = build(105, 125, 13);
  const other = build(106, 125, 13);
  assert.notEqual(first.radius, other.radius);
  assert.deepEqual(build(105, 125, 13), first);
});
