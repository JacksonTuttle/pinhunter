import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cards,
  defaultCard,
  holesFor,
  nines,
  routeCard,
  selectCard,
  teesFor,
} from '../src/features/play/yardages.ts';
import {
  area,
  courseSurface,
  mapHoles,
  mappedRoutes,
  separation,
  siteHoles,
} from '../src/features/terrain/land.ts';
import { inside } from '../src/features/terrain/polygon.ts';
import { cameraFrame, preset } from '../src/features/terrain/camera.ts';
import { mappedGreen } from '../src/features/play/greenDistance.ts';

test('course metadata and route selection defer terrain work until first use', () => {
  let reads = 0;
  const land = courseSurface(-1, area, () => {
    reads++;
    return new Float32Array([100, 110, 103, 109]);
  });
  const [hole] = mappedRoutes(land, [
    {
      way: 1,
      boundary: [],
      points: [
        [area.west, area.north],
        [area.west + 0.01, area.north - 0.01],
      ],
    },
  ]);
  assert.ok(hole && hole.length > 0);
  assert.equal(reads, 0);
  assert.equal(land.heightAt(hole.tee), 100);
  assert.ok(Number.isFinite(land.surfaceAt(hole.pin)));
  assert.equal(land.gridSize, 2);
  assert.equal(reads, 1);
});

test('all published tee and nine selections pair each scorecard hole with the same physical green', () => {
  for (const base of cards) {
    const available = nines(base);
    const routes =
      available.length === 3
        ? available.flatMap((first) => available.map((last) => routeCard(base, first, last)))
        : available.length
          ? available.map((name) => routeCard(base, name))
          : [base];
    for (const route of routes)
      for (const tee of teesFor(route)) {
        const card = selectCard(route, tee);
        const holes = holesFor(card);
        const map = mapHoles(card);
        assert.equal(map.length, holes.length, card.version);
        const physical = siteHoles(card);
        for (const [i, h] of map.entries()) {
          const offset = available.length
            ? available.indexOf((i < 9 ? route.routing : route.backNine)!) * 9 + (i % 9)
            : i;
          assert.equal(h.way, physical[offset]!.way, card.version + ' ' + tee + ' hole ' + (i + 1));
          assert.ok(holes[i]!.yards > 0);
        }
      }
  }
});

test('mapped green centers and edge distances stay consistent across all playable holes and camera rotations', () => {
  for (const card of cards)
    for (const [i, hole] of siteHoles(card).entries()) {
      const name = card.version + ' hole ' + (i + 1);
      assert.ok(inside(hole.pin, hole.boundary), name + ' center');
      const green = mappedGreen(hole, hole.tee);
      assert.ok(
        green.front !== undefined &&
          green.back !== undefined &&
          green.front <= green.center &&
          green.center <= green.back,
        name + ' edges',
      );
      const base = preset(hole, 'Green');
      for (const angle of [0, 90, 180, 270]) {
        const view = cameraFrame(
          { ...base, yaw: base.yaw + (angle * Math.PI) / 180 },
          390,
          640,
          50,
          844,
        );
        const p = view.project(hole.pin);
        const hit = view.pick(p.x, p.y);
        assert.ok(
          p.visible && hit && inside(hit, hole.boundary) && separation(hit, hole.pin) < 0.25,
          name + ' at ' + angle + '°',
        );
      }
    }
});

test('Eagle Hills 7 keeps its flag on the green across screen sizes, tilt and rotation', () => {
  const hole = mapHoles(defaultCard)[6]!;
  assert.equal(hole.green, 1227473406);
  const green = preset(hole, 'Green');
  for (const [width, height] of [
    [375, 667],
    [430, 932],
  ] as const)
    for (const pitch of [32, 55, 72])
      for (let yaw = 0; yaw < 360; yaw += 15) {
        const view = cameraFrame(
          { ...green, pitch: (pitch * Math.PI) / 180, yaw: (yaw * Math.PI) / 180 },
          width,
          height - 160,
          48,
          height,
        );
        const mark = view.project(hole.pin);
        const fix = view.pick(mark.x, mark.y);
        assert.ok(
          mark.visible && fix && inside(fix, hole.boundary) && separation(fix, hole.pin) < 0.25,
          width + 'pt ' + yaw + '° at ' + pitch + '°',
        );
      }
});
