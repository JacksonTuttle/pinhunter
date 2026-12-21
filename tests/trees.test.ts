import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tree, treeTriangles, treeVertices } from '../src/features/terrain/trees.ts';

function build(x: number, z: number, height: number) {
  const vertices: [number, number, number, number, number, number][] = [];
  const faces: [number, number, number][] = [];
  const radius = tree(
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

test('the same tree keeps its shape across rebuilds while neighbouring crowns vary', () => {
  const first = build(105, 125, 13);
  const other = build(106, 125, 13);
  assert.notEqual(first.radius, other.radius);
  assert.deepEqual(build(105, 125, 13), first);
});
