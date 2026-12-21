import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catalog } from '../src/features/courses/catalog.ts';
import { cards } from '../src/features/play/yardages.ts';
import { cameraFrame, degrees } from '../src/features/terrain/camera.ts';
import {
  groundSurface,
  mapHoles,
  separation,
  terrainScale,
  type Ground,
} from '../src/features/terrain/land.ts';
import { inside, nearestEdge } from '../src/features/terrain/polygon.ts';
import { arrowSpacing, greenSpan, greenTexture } from '../src/features/terrain/greenTexture.ts';
import { terrain } from '../src/features/terrain/mesh.ts';
import {
  cartPaths,
  pathTexture,
  canopyShade,
  grassRoots,
  turfTexture,
  relief,
} from '../src/features/terrain/turf.ts';
import detailPacks from '../assets/course/relief.json' with { type: 'json' };
import pathPacks from '../assets/course/cartPaths.json' with { type: 'json' };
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
  assert.deepEqual([...mask.slice(144, 148)], [0, 255, 0, 0]);
  const roots = grassRoots(mask, 10);
  assert.equal(roots.length, 10);
  assert.deepEqual(grassRoots(mask, 10), roots);
  assert.ok(roots.every((at) => mask[at * 4 + 2] === 255));
  assert.equal(grassRoots(turfTexture(undefined, 1), 10).length, 0);
});

test('cart paths are open centerlines on known maps, including all playable courses', () => {
  const sites = new Set(catalog.map((site) => site.id));
  assert.equal(Object.keys(pathPacks).length, 62);
  const area = { width: 2300, depth: 1450 };
  for (const [id, lines] of Object.entries(pathPacks)) {
    assert.ok(sites.has(Number(id)));
    const paths = cartPaths(Number(id), area);
    assert.ok(paths.length && paths.length === lines.length);
    for (const [i, { width, points }] of paths.entries()) {
      assert.match(lines[i]!, /^[\w-]+$/);
      assert.equal(lines[i]!.length, 1 + points.length * 4);
      assert.ok(width >= 1.2 && width <= 4 && points.length >= 2);
      for (const { x, z } of points) {
        assert.ok(x >= 0 && x <= area.width && z >= 0 && z <= area.depth);
      }
    }
  }
  for (const card of cards) assert.ok(mapHoles(card)[0]!.land.paths.length, card.version);
  assert.deepEqual(cartPaths(-1, area), []);
});

test('path widths follow metres on rectangular maps and leave gaps between separate ways', () => {
  const area = { width: 32, depth: 64 };
  const size = 64;
  const paths = [
    {
      width: 2.4,
      points: [
        { x: 0, z: 10.5 },
        { x: 8.25, z: 10.5 },
        { x: 8.25, z: 30.5 },
      ],
    },
    {
      width: 2.4,
      points: [
        { x: 24, z: 30.5 },
        { x: 32, z: 30.5 },
      ],
    },
  ];
  const mask = new Uint8Array(size * size * 4).fill(255);
  assert.equal(pathTexture({ paths: [], area }, size, mask), undefined);
  const coverage = pathTexture({ paths, area }, size, mask)!;
  const at = (x: number, z: number) => coverage[z * size + x]!;
  assert.equal(at(0, 10), 255);
  assert.equal(at(16, 20), 255);
  assert.equal(at(63, 30), 255);
  assert.ok(at(18, 20) > 127 && at(20, 20) === 0);
  assert.equal(at(10, 11), at(18, 20));
  assert.equal(at(8, 20), 0);
  assert.equal(at(32, 30), 0);
  assert.equal(at(0, 31), 0);
  assert.deepEqual([...mask.slice(10 * size * 4, 10 * size * 4 + 4)], [255, 255, 0, 255]);
  assert.deepEqual([...mask.slice(0, 4)], [255, 255, 255, 255]);
  assert.deepEqual(pathTexture({ paths: paths.toReversed(), area }, size, mask), coverage);
});

test('canopy shade stays registered to the tree without changing grass coverage', () => {
  const size = 64;
  const mask = turfTexture(undefined, size);
  mask.fill(85);
  const shade = canopyShade(mask, size, { width: 128, depth: 64 });
  const alpha = (x: number, z: number) => mask[4 * (z * size + x) + 3]!;
  shade(61, 30.5, 16, 5);
  assert.equal(alpha(30, 30), 172);
  assert.equal(alpha(33, 34), 255);
  assert.equal(alpha(27, 26), 85);
  const first = mask.slice();
  shade(61, 30.5, 16, 5);
  assert.deepEqual(mask, first);
  shade(127, 20, 10, 6);
  shade(0, 0, 10, 6);
  assert.equal(alpha(0, 21), 85);
  assert.equal(alpha(63, 1), 85);
  assert.ok(mask.every((v, i) => i % 4 === 3 || v === 85));
});

test('on maps without cuts the shadow layer leaves aerial coverage intact', () => {
  const { area } = mapHoles(cards[0]!)[0]!.land;
  const land = groundSurface(-1, area, new Float32Array(4), {
    base: 0,
    buildings: [],
    // One 13-metre crown at grid column 336, row 305.
    crowns: ['9c8hd'],
    water: { vertices: [], indices: [] },
  });
  const { mask, size } = terrain(land);
  assert.equal(size, 512);
  assert.equal(mask.length, size * size * 4);
  assert.ok(mask.some((value) => value > 0));
  assert.ok(mask.every((value, i) => i % 4 === 3 || value === 0));
});

test('fine terrain rejoins the original grid and preserves the tee, pin and bunker heights', () => {
  assert.equal(Object.keys(detailPacks).length, cards.length);
  for (const card of cards) {
    const holes = mapHoles(card);
    const { land } = holes[0]!;
    const { area, detail } = land;
    assert.ok(detail);
    const { steps, keys, starts, offset } = detail;
    const n = land.gridSize - 1;
    assert.ok(keys.length && keys.length === new Set(keys).size);
    assert.ok(Math.max(area.width, area.depth) / (steps * n) < 3.7);
    for (const key of keys) {
      assert.ok(starts[key] && !land.cells.has(key));
      const i = key % n,
        j = Math.floor(key / n);
      for (const t of [0.25, 0.5, 0.75]) {
        const x = ((i + t) * area.width) / n,
          z = ((j + t) * area.depth) / n;
        const edgeX = (i * area.width) / n,
          edgeZ = (j * area.depth) / n;
        assert.ok(
          Math.abs(offset({ x: edgeX - 0.0001, z }) - offset({ x: edgeX + 0.0001, z })) < 0.001,
        );
        assert.ok(
          Math.abs(offset({ x, z: edgeZ - 0.0001 }) - offset({ x, z: edgeZ + 0.0001 })) < 0.001,
        );
      }
    }
    for (const h of holes) {
      assert.equal(offset(h.tee), 0);
      assert.equal(offset(h.pin), 0);
    }
  }
});

test('display relief exaggerates only the terrain while measured elevations stay in metres', () => {
  const area = mapHoles()[0]!.land.area;
  const land = groundSurface(-1, area, new Float32Array([10, 10, 20, 20]));
  const low = { x: 0, z: 0 };
  const high = { x: 0, z: area.depth };
  const mid = { x: area.width / 2, z: area.depth / 2 };
  assert.equal(land.heightAt(mid), 15);
  assert.equal(land.heightAt(high) - land.heightAt(low), 10);
  assert.equal(land.surfaceAt(high) - land.surfaceAt(low), 15);
  assert.equal(land.surfaceAt(mid), 22.5);
  assert.equal(land.surfaceAt(low), land.surfaceAt({ x: area.width, z: 0 }));
});

test('a green uses unscaled feet, preserves the downhill direction and leaves level ground flat', () => {
  const pin = { x: 32, z: 32 };
  const field = (rise: number) =>
    greenTexture({ heightAt: (p) => 100 + (p.x - pin.x) * rise * 0.3048, detail: undefined }, pin);
  const flat = field(0);
  const slope = field(0.1);
  const index = (x: number) => 4 * (x + 32 * greenSpan);
  function feet(pixels: Uint8Array, x: number) {
    const i = index(x);
    return (pixels[i]! * 256 + pixels[i + 1]! - 32768) / 1024;
  }
  for (let i = 6; i <= 57; i++) {
    assert.equal(feet(flat, i), 0);
    assert.equal(flat[index(i) + 2], 0);
    assert.ok(Math.abs(feet(slope, i) - (i + 0.5 - pin.x) * 0.1) < 0.001);
    assert.ok(Math.abs(slope[index(i) + 2]! / 255 - 0.1) < 0.003);
  }
});

test('downhill arrows follow east, south and diagonal slopes and omit near-level ground', () => {
  const pin = { x: 32, z: 32 };
  const ring = [
    { x: 20, z: 20 },
    { x: 44, z: 20 },
    { x: 44, z: 44 },
    { x: 20, z: 44 },
  ];
  for (const [east, south] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, -1],
    [-1, -1],
    [0, 0],
    [0.1, 0],
  ] as const) {
    const pixels = greenTexture(
      {
        heightAt: (p) => 50 - (east * p.x + south * p.z) * 0.02,
        detail: undefined,
      },
      pin,
      ring,
    );
    const bearing = (x: number, z: number) => pixels[4 * (x + greenSpan * z) + 3]!;
    assert.equal(bearing(32, 32), 0); // flag
    assert.equal(bearing(20, 32), 0); // inside, next to the fringe
    assert.equal(bearing(48, 32), 0); // off the green
    const code = bearing(36, 32);
    if (Math.hypot(east, south) < 1) {
      assert.equal(code, 0);
    } else {
      assert.ok(code > 0);
      const angle = ((code - 128) * Math.PI) / 127;
      assert.ok(
        (Math.cos(angle) * east + Math.sin(angle) * south) / Math.hypot(east, south) > 0.999,
      );
    }
  }
});

test('every mapped arrow points down the displayed contours and stays inside its green', () => {
  for (const { land, pin, boundary } of cards.flatMap(mapHoles)) {
    const pixels = greenTexture(land, pin, boundary);
    const level = (k: number) => pixels[4 * k]! * 256 + pixels[4 * k + 1]!;
    let arrows = 0;
    for (let k = 0; k < greenSpan * greenSpan; k++) {
      const code = pixels[4 * k + 3]!;
      if (!code) continue;
      const x = k % greenSpan,
        z = Math.floor(k / greenSpan);
      assert.equal(x % arrowSpacing, 0);
      assert.equal(z % arrowSpacing, 0);
      const p = { x: pin.x + x + 0.5 - greenSpan / 2, z: pin.z + z + 0.5 - greenSpan / 2 };
      assert.ok(inside(p, boundary) && nearestEdge(p, [boundary]).distance >= 1.6);
      const angle = ((code - 128) * Math.PI) / 127;
      const east = level(k + 1) - level(k - 1);
      const south = level(k + greenSpan) - level(k - greenSpan);
      assert.ok(Math.cos(angle) * east + Math.sin(angle) * south < 0);
      arrows++;
    }
    assert.ok(arrows > 0);
  }
});

test('modeled lips and floors match the mesh, ray picks and displayed green heights', () => {
  assert.equal(relief(-1.6), 0);
  assert.ok(relief(0) > 0);
  assert.ok(relief(3) < -1);
  for (const card of cards) {
    const holes = mapHoles(card);
    const { land } = holes[0]!;
    const { vertices, mask, size } = terrain(land);
    let refined = 0;
    for (let i = land.gridSize ** 2 * 6; i < vertices.length && vertices[i + 3]! >= 0; i += 6) {
      const point = { x: vertices[i]!, z: vertices[i + 2]! };
      assert.ok(Math.abs(land.surfaceAt(point) - vertices[i + 1]!) < 0.002);
      if (Math.abs(land.displayHeightAt(point) - vertices[i + 1]!) > 0.05) refined++;
    }
    assert.ok(refined > 100, card.version);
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
      if (y > land.displayHeightAt(p) + 0.15) lip = true;
      if (vertices[i + 4]! > 3.5) floor = p;
    }
    assert.ok(stems > 0 && stems <= 11000 * 8, card.version);
    assert.ok(lip && floor, card.version);
    assert.ok(land.displayHeightAt(floor) - land.surfaceAt(floor) > 1);
    for (const yaw of [0, 90, 180, 270]) {
      const view = cameraFrame(
        { land, focus: floor, range: 40, yaw: yaw * degrees, pitch: 62 * degrees },
        393,
        640,
      );
      const hit = view.pick(196.5, 320);
      assert.ok(hit && separation(hit, floor) < 0.05, card.version);
    }
    for (const h of holes) {
      for (const point of [h.pin, h.tee]) {
        assert.equal(land.heightAt(point) * terrainScale, land.surfaceAt(point));
      }
    }
  }
});
