import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catalog } from '../src/features/courses/catalog.ts';
import { cards } from '../src/features/play/yardages.ts';
import { cameraFrame, degrees } from '../src/features/terrain/camera.ts';
import { mapHoles, separation, type Ground } from '../src/features/terrain/land.ts';
import { terrain } from '../src/features/terrain/mesh.ts';
import { grassRoots, turfTexture, relief } from '../src/features/terrain/turf.ts';
import packs from '../assets/course/turf.json' with { type: 'json' };

test('each site has a complete set of local rings and bunker tiles', () => {
  assert.deepEqual(Object.keys(packs).map(Number).sort(), catalog.map((site) => site.id).sort());
  const entries = Object.values(packs);
  assert.equal(entries.filter((t) => t.cuts.length).length, 76);
  assert.equal(entries.filter((t) => t.long.length).length, 76);
  for (const [id, pack] of Object.entries(packs)) {
    const { steps, cuts } = pack;
    assert.ok(steps >= 6 && steps <= 16, id);
    assert.equal(cuts.length % (3 + (steps + 1) ** 2), 0, id);
    assert.match(cuts, /^[\w-]*$/);
    for (const ring of [
      ...pack.short,
      ...pack.fairway,
      ...pack.long,
      ...pack.fringe,
      ...pack.omit,
    ]) {
      assert.ok(ring.length >= 12 && ring.length % 4 === 0, id);
      assert.match(ring, /^[\w-]+$/);
    }
  }
});

test('rough surrounds a cut opening and grass clumps stay out of excluded areas', () => {
  const mask = turfTexture(
    {
      steps: 6,
      cuts: '',
      fringe: ['0000__00____00__'],
      fairway: [],
      short: [],
      long: ['0000__00____00__', 'ggggMgggMgMgggMg'],
      omit: ['0000gg00gggg00gg'],
    },
    8,
  );
  assert.deepEqual([...mask.slice(0, 4)], [0, 0, 0, 0]);
  assert.deepEqual([...mask.slice(144, 148)], [0, 255, 0, 255]);
  const roots = grassRoots(mask, 10);
  assert.equal(roots.length, 10);
  assert.deepEqual(grassRoots(mask, 10), roots);
  assert.ok(roots.every((at) => mask[at * 4 + 2] === 255));
  assert.equal(grassRoots(turfTexture(undefined, 1), 10).length, 0);
});

test('modeled lips and floors match the mesh, ray picks and original green heights', () => {
  assert.equal(relief(-1.6), 0);
  assert.ok(relief(0) > 0);
  assert.ok(relief(3) < -1);
  for (const card of cards) {
    const holes = mapHoles(card);
    const { land } = holes[0]!;
    const { vertices, mask, size } = terrain(land);
    assert.equal(mask.length, size * size * 4);
    assert.ok(land.turf?.fairway.length && land.turf.long.length);
    let floor: Ground | undefined;
    let lip = false;
    let stems = 0;
    for (let i = 0; i < vertices.length; i += 6) {
      const tag = vertices[i + 3];
      if (tag === -8) stems++;
      if (tag !== -7) continue;
      const p = { x: vertices[i]!, z: vertices[i + 2]! };
      const y = vertices[i + 1]!;
      assert.ok(Math.abs(land.surfaceAt(p) - y) < 0.002, card.version);
      if (y > land.heightAt(p) + 0.15) lip = true;
      if (vertices[i + 4]! > 3.5) floor = p;
    }
    assert.ok(stems > 0 && stems <= 11000 * 8, card.version);
    assert.ok(lip && floor, card.version);
    assert.ok(land.heightAt(floor) - land.surfaceAt(floor) > 1);
    for (const yaw of [0, 90, 180, 270]) {
      const view = cameraFrame(
        { land, focus: floor, range: 40, yaw: yaw * degrees, pitch: 62 * degrees },
        393,
        640,
      );
      const hit = view.pick(196.5, 320);
      assert.ok(hit && separation(hit, floor) < 0.05, card.version);
    }
    for (const h of holes) assert.equal(land.heightAt(h.pin), land.surfaceAt(h.pin));
  }
});
