import { defaultCard, holesFor } from '../src/features/play/yardages.ts';
import { terrain } from '../src/features/terrain/mesh.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  along,
  area,
  earthUrl,
  heightAt,
  holes,
  separation,
  toGround,
  toDemo,
} from '../src/features/terrain/land.ts';
import {
  bounded,
  cameraFrame,
  flight,
  overview,
  preset,
  transition,
  degrees,
} from '../src/features/terrain/camera.ts';
import { contact, drag } from '../src/features/terrain/controls.ts';
import {
  adjustScore,
  correctScore,
  moveTo,
  editHole,
  startRound,
  totals,
} from '../src/features/play/golf.ts';
import { decode, initialProgress } from '../src/services/progress.ts';

test('18 unique mapped routes stay inside the aerial and have individual Earth destinations', () => {
  assert.equal(holes.length, 18);
  assert.equal(new Set(holes.map((h) => h.way)).size, 18);
  assert.equal(new Set(holes.map(earthUrl)).size, 18);
  for (const h of holes) {
    assert.ok(h.length > 90 && h.length < 600);
    const url = new URL(earthUrl(h));
    assert.equal(url.origin, 'https://earth.google.com');
    const [lat, lon] = url.pathname.split('@')[1]!.split(',').map(Number);
    const midpoint = along(h, 0.5);
    assert.ok(Math.abs(lat! - (area.north - (midpoint.z / area.depth) * area.latitude)) < 1e-6);
    assert.ok(Math.abs(lon! - (area.west + (midpoint.x / area.width) * area.longitude)) < 1e-6);
    for (const p of h.path) {
      assert.ok(p.x > 0 && p.x < area.width && p.z > 0 && p.z < area.depth);
      assert.ok(heightAt(p) > 0 && heightAt(p) < 42);
    }
  }
});

test('route-relative aim is reversible across doglegs, including both edges of the demo corridor', () => {
  holes.forEach((h, index) => {
    const yards = holesFor(defaultCard)[index]!.yards;
    for (let i = 0; i <= 40; i++) {
      for (const x of [-60, 0, 26, 60]) {
        const p = { x, y: (yards * i) / 40 };
        const r = toDemo(h, toGround(h, p, yards), yards);
        assert.ok(Math.hypot(p.x - r.x, p.y - r.y) < 1e-5);
      }
    }
    const clamped = toDemo(h, { x: -2000, z: 5500 }, yards);
    assert.ok(Math.abs(clamped.x) <= 60 && clamped.y >= 0 && clamped.y <= yards);
  });
});

test('overview fits doglegs and terrain picking recovers points on all 18 holes', () => {
  for (const h of holes)
    for (const [width, height, inset] of [
      [320, 403, 20],
      [375, 602, 44],
      [393, 726, 59],
      [430, 818, 59],
    ] as const) {
      const pose = overview(h, width, height, inset);
      const { project, pick } = cameraFrame(pose, width, height);
      for (const p of h.path) {
        const screen = project(p);
        assert.ok(screen.visible && screen.x > 59 && screen.x < width - 59);
        assert.ok(screen.y >= inset + 62 && screen.y <= height - 84);
        const hit = pick(screen.x, screen.y);
        assert.ok(hit && separation(hit, p) < 0.15);
      }
    }
});

test('orbit, pan, pinch, flight and reset keep a usable camera', () => {
  const h = holes[8]!,
    base = preset(h, 'Hole');
  const one = contact([{ pageX: 100, pageY: 120 }]);
  const next = contact([{ pageX: 154, pageY: 150 }]);
  const orbit = drag(base, one, next, 700, false);
  assert.notEqual(orbit.yaw, base.yaw);
  assert.notEqual(orbit.pitch, base.pitch);
  assert.deepEqual(orbit.focus, base.focus);
  assert.notDeepEqual(drag(base, one, next, 700, true).focus, base.focus);
  const zoom = drag(base, { ...one, gap: 40 }, { ...one, gap: 80 }, 700, false);
  assert.equal(zoom.range, base.range / 2);
  assert.equal(bounded({ ...base, pitch: 99 }).pitch, 86 * degrees);
  assert.ok(
    Math.abs(transition(base, { ...base, yaw: 2 * Math.PI + base.yaw }, 0.5).yaw - base.yaw) <
      1e-12,
  );
  assert.ok(separation(flight(h, 1).focus, h.pin) < 1e-5);
  assert.ok(separation(flight(h, 0).focus, base.focus) < 1e-5);
});

test('golfer appearance is optional, validated and saved independently of rounds', () => {
  for (const appearance of [
    { polo: 0, tone: 0 },
    { polo: 4, tone: 5 },
  ]) {
    const snapshot = { ...initialProgress, appearance };
    assert.deepEqual(decode(JSON.stringify(snapshot)), snapshot);
  }
  assert.deepEqual(decode(JSON.stringify(initialProgress)), initialProgress);
  for (const appearance of [
    null,
    {},
    { polo: 6, tone: 1 },
    { polo: -1, tone: 3 },
    { polo: 1, tone: 1.5 },
  ]) {
    assert.throws(() => decode(JSON.stringify({ ...initialProgress, appearance })));
  }
});

test('correcting an earlier score preserves the cursor and shot data and updates totals', () => {
  const shots = [{ club: 'Driver', landing: { x: 0, y: 290 } }];
  const original = moveTo(editHole(startRound(9, '2026-12-18T13:00:00Z'), { shots, gir: true }), 1);
  const old = original.scores[0]!;
  const draft = adjustScore(old, 'strokes', -1);
  const revised = correctScore(original, 0, { ...draft, fairway: true, shots: [] });
  assert.equal(revised.index, 1);
  assert.equal(old.strokes, 4);
  assert.equal(revised.scores[0]!.shots, shots);
  assert.equal(revised.scores[0]!.gir, true);
  assert.equal(revised.scores[0]!.fairway, true);
  assert.equal(totals(revised).relative, -1);
  assert.equal(correctScore(original, 2, draft), original);
  assert.equal(correctScore(original, 0, { ...old, putts: 8 }), original);
  assert.equal(correctScore(original, 0, { ...old, strokes: 0 }), original);
});

test('indexed terrain, roofs and tree crowns generate finite vertices and valid triangles', () => {
  const { vertices, indices } = terrain();
  assert.ok(vertices.every(Number.isFinite));
  assert.equal(vertices.length % 6, 0);
  assert.equal(indices.length % 3, 0);
  assert.ok(indices.every((index) => index < vertices.length / 6));
  assert.ok(indices.at(-1)! > 0);
});

test('the ball camera frames the remaining shot on each hole, including side misses', () => {
  for (const hole of holes) {
    for (const x of [-25, 0, 25]) {
      const ball = toGround(hole, { x, y: 285 }, 384);
      const frame = cameraFrame(preset(hole, 'Ball', ball), 320, 390);
      const start = frame.project(ball),
        end = frame.project(hole.pin);
      assert.ok(start.visible && end.visible);
      assert.ok(Math.abs(start.x - 160) < 2 && Math.abs(end.x - 160) < 2);
      assert.ok(start.y - end.y > 100);
    }
  }
});
