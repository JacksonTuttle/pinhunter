import assert from 'node:assert/strict';
import { test } from 'node:test';
import woodland from '../assets/course/woodland.json' with { type: 'json' };
import { distanceToHole } from '../src/features/play/greenDistance.ts';
import { cards } from '../src/features/play/yardages.ts';
import {
  type Land,
  eagle,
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

function decode(land: Land, code: string) {
  assert.match(code, /^(?:[0-9a-z]{5})*$/);
  return (code.match(/.{5}/g) ?? []).map((value) => ({
    x: (parseInt(value.slice(0, 2), 36) * land.area.width) / 1295,
    z: (parseInt(value.slice(2, 4), 36) * land.area.depth) / 1295,
    height: parseInt(value[4]!, 36),
  }));
}

test('both layers keep clear of every physical hole and avoid duplicate crowns', () => {
  for (const card of cards) {
    const holes = siteHoles(card);
    const { land } = holes[0]!;
    const pack = packs[land.id];
    assert.ok(pack, card.version);
    assert.equal(imageryCredit(land), 'USDA NAIP');
    const crowns = decode(land, pack.crowns);
    const forest = decode(land, pack.forest);
    assert.ok(crowns.length > 0 && forest.length <= 10000);
    assert.ok(crowns.length * treeVertices + forest.length * woodlandVertices <= 250000);
    const roots = [...crowns, ...forest].sort((a, b) => a.x - b.x);
    for (const [index, p] of roots.entries()) {
      for (let i = index - 1; i >= 0 && p.x - roots[i]!.x < 6; i--) {
        assert.ok(separation(p, roots[i]!) >= 6, card.version);
      }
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

test('Eagle Hills 16 has open ground behind the green and scattered trees to the sides', () => {
  const pack = packs[eagle.id]!;
  const roots = decode(eagle, pack.crowns + pack.forest);
  // Two spurious rows used to follow the diagonal crossing and the road.
  assert.ok(!roots.some(({ x, z }) => x > 1590 && x < 1650 && z > 630 && z < 686));
  assert.ok(!roots.some(({ x, z }) => x > 1667 && x < 1678 && z > 570 && z < 770));
  const rear = roots.filter(({ x, z }) => x > 1590 && x < 1645 && z >= 686 && z < 708);
  assert.equal(rear.length, 1);
  assert.ok(separation(rear[0]!, { x: 1631, z: 690 }) < 5);
  for (const p of [
    { x: 1585, z: 693 },
    { x: 1658, z: 738 },
  ]) {
    assert.ok(roots.some((root) => separation(root, p) < 6));
  }
});

test('River Wilds 1 keeps its open fairway, isolated right trees and creek canopy', () => {
  assert.equal(imageryCredit(river), 'USDA NAIP');
  const pack = packs[river.id]!;
  assert.equal(pack.forest, '');
  const crowns = decode(river, pack.crowns);
  // The dark edge of the pond beside the creek is open in the aerial.
  assert.ok(!crowns.some(({ x, z }) => x > 385 && x < 445 && z > 351 && z < 405));
  // The September 2025 photo shows one small tree at the path fork.
  // The rest of the dark strip between the tee and creek is open.
  const strip = crowns.filter(({ x, z }) => x > 445 && x < 508 && z > 450 && z < 550);
  assert.equal(strip.length, 1);
  assert.ok(separation(strip[0]!, { x: 474, z: 485 }) < 4);
  assert.equal(strip[0]!.height, 4);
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
