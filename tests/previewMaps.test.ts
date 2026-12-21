import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  catalog,
  findCourses,
  milesBetween,
  nearestCourse,
} from '../src/features/courses/catalog.ts';
import { previewLand, type PreviewPack } from '../src/features/courses/previewLand.ts';
import { holePreview, photoTransform } from '../src/features/courses/holePreview.ts';
import { mappedGreen } from '../src/features/play/greenDistance.ts';
import { terrain } from '../src/features/terrain/mesh.ts';
import { cameraFrame, preset } from '../src/features/terrain/camera.ts';
import { onMap, mapYards } from '../src/features/terrain/measure.ts';
import { localPoint, separation } from '../src/features/terrain/land.ts';

const previews = catalog.filter((s) => !s.card);
const pack = (id: number): PreviewPack =>
  JSON.parse(readFileSync(new URL('../assets/previews/' + id + '.json', import.meta.url), 'utf8'));

test('Home finds the closest playable course even at a preview-only site', () => {
  const playable = catalog.filter((site) => site.card);
  for (const site of catalog) {
    const choice = nearestCourse(site);
    assert.ok(choice?.site.card);
    assert.equal(choice.miles, Math.min(...playable.map((other) => milesBetween(site, other))));
    if (site.card) assert.deepEqual(choice, { site, miles: 0 });
  }
  const elmwood = findCourses('Elmwood Park')[0]!.site;
  const choice = nearestCourse(elmwood)!;
  assert.equal(choice.site.name, 'Benson Park Golf Course');
  assert.ok(choice.miles > 3.5 && choice.miles < 3.6);
  assert.equal(nearestCourse({ latitude: NaN, longitude: 0 }), null);
});

test('previews appear only in searches and follow playable matches even when closer', () => {
  for (const site of previews) {
    assert.ok(findCourses(site.name).some((result) => result.site === site && !result.site.card));
  }
  const academy = findCourses('  academy  PAPILLION ')[0]!.site;
  assert.equal(academy.name, 'Eagle Hills Academy Golf Course');
  const matches = findCourses('eAgLe', academy);
  assert.deepEqual(
    matches.map(({ site }) => site.name),
    [
      'Eagle Hills Golf Course',
      'Eagle Run Golf Course',
      'Eagle Hills Academy Golf Course',
      'Iron Eagle Golf Course',
    ],
  );
  assert.equal(matches[2]?.miles, 0);
  assert.deepEqual(findCourses('  \t ', academy), findCourses('', academy));
  assert.ok(findCourses('', academy).every(({ site }) => site.card));
});

test('every preview has its own aerial, elevation, and finite terrain mesh', () => {
  const registry = readFileSync(
    new URL('../src/features/courses/previewMaps.ts', import.meta.url),
    'utf8',
  );
  for (const site of previews) {
    const { id, name } = site;
    for (const ext of ['jpg', 'json'])
      assert.ok(registry.includes('assets/previews/' + id + '.' + ext), name);
    const image = readFileSync(new URL('../assets/previews/' + id + '.jpg', import.meta.url));
    assert.equal(image.readUInt16BE(0), 0xffd8, name);
    assert.equal(image.readUInt16BE(image.length - 2), 0xffd9, name);
    const { land } = previewLand(site, pack(id), id);
    assert.equal(land.preview?.photo, id);
    const center = localPoint(land, site.longitude, site.latitude);
    assert.ok(separation(center, { x: land.area.width / 2, z: land.area.depth / 2 }) < 1, name);
    const frame = cameraFrame(
      { land, focus: center, yaw: 0, pitch: Math.PI / 4, range: land.area.width * 0.85 },
      375,
      375,
    );
    const hit = frame.pick(187.5, 187.5);
    assert.ok(hit && separation(hit, center) < 2, name);
    const { vertices, indices, paths, size } = terrain(land);
    if (land.paths.length) {
      assert.ok(
        paths?.some((value) => value > 0),
        name,
      );
      assert.equal(paths?.length, size * size, name);
    } else assert.equal(paths, undefined, name);
    assert.equal(vertices.length % 6, 0, name);
    assert.equal(indices.length % 3, 0, name);
    assert.ok(vertices.every(Number.isFinite), name);
    assert.ok(
      indices.every((n) => n < vertices.length / 6),
      name,
    );
    const heights = new Set<number>();
    for (let i = 1; i < land.gridSize ** 2 * 6; i += 6) heights.add(vertices[i]!);
    assert.ok(heights.size > 1, name);
  }
});

test('preview routes keep playable scorecards separate and use green edges only when matched', () => {
  let count = 0,
    matched = 0;
  for (const site of previews) {
    const { holes } = previewLand(site, pack(site.id), site.id);
    assert.equal(holes.length, site.holes?.length ?? 0, site.name);
    for (const hole of holes) {
      count++;
      assert.ok(
        hole.path.every((p) => onMap(hole, p)),
        site.name,
      );
      const reading = mappedGreen(hole, hole.tee);
      assert.equal(reading.center, Math.round(mapYards(hole.tee, hole.pin, hole)));
      assert.ok(reading.center > 0, site.name);
      if (hole.green) {
        matched++;
        assert.ok(reading.front !== undefined && reading.front <= reading.center, site.name);
        assert.ok(reading.back !== undefined && reading.back >= reading.center, site.name);
      } else {
        assert.equal(reading.front, undefined);
        assert.equal(reading.back, undefined);
      }
      const player = cameraFrame(preset(hole, 'Player'), 320, 337);
      const ball = player.project(hole.tee);
      const picked = player.pick(ball.x, ball.y);
      assert.ok(
        ball.visible && ball.y < 265 && picked && separation(picked, hole.tee) < 0.1,
        site.name,
      );
      const view = cameraFrame(preset(hole, 'Green'), 375, 667);
      const flag = view.project(hole.pin);
      const point = view.pick(flag.x, flag.y);
      assert.ok(point && separation(point, hole.pin) < 0.5, site.name);
    }
  }
  assert.equal(count, 621);
  assert.equal(matched, 595);
});

test('the offline aerial and remote detail put each tee and route point in the same place', () => {
  for (const site of previews.filter((s) => s.holes)) {
    const { area } = pack(site.id);
    for (const route of site.holes!) {
      const frame = holePreview(route);
      const photo = photoTransform(frame, area);
      frame.path.forEach((p, i) => {
        const u = ((route[i * 2 + 2]! - area.west) / area.longitude - 0.5) * photo.scale;
        const v = ((area.north - route[i * 2 + 1]!) / area.latitude - 0.5) * photo.scale;
        const x = 400 * (0.5 + photo.x + u * Math.cos(frame.angle) - v * Math.sin(frame.angle));
        const y = 400 * (0.5 + photo.y + u * Math.sin(frame.angle) + v * Math.cos(frame.angle));
        assert.ok(Math.hypot(x - p.x, y - p.y) < 1, site.name);
      });
    }
  }
});

test('truncated and corrupt elevation data cannot silently produce a flat course', () => {
  const site = previews[0]!,
    data = pack(site.id);
  for (const heights of [data.heights.slice(0, -1), '*' + data.heights, data.heights + '0']) {
    assert.throws(() => previewLand(site, { ...data, heights }, 0));
  }
});
