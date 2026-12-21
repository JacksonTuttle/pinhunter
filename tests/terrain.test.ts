import { cards, defaultCard, holesFor } from '../src/features/play/yardages.ts';
import {
  adjustmentDirection,
  inLandingZone,
  localTap,
  prefersFlag,
  rulerTap,
  roundViewport,
  shotDistances,
  stepAim,
  tee,
} from '../src/features/play/geometry.ts';
import { clubShape, golferPlacement, golferSize } from '../src/features/terrain/appearance.ts';
import { terrain } from '../src/features/terrain/mesh.ts';
import { overhead as overheadFrame } from '../src/features/terrain/overhead.ts';
import { measureShot } from '../src/features/terrain/measure.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  along,
  area,
  earthUrl,
  heightAt,
  holes,
  mapHoles,
  separation,
  toGround,
  toDemo,
} from '../src/features/terrain/land.ts';
import {
  bounded,
  cameraFrame,
  flight,
  flyover,
  greenRelief,
  greenView,
  gpsBallView,
  overview,
  preset,
  transition,
  degrees,
} from '../src/features/terrain/camera.ts';
import {
  contact,
  cameraGesture,
  isMapTap,
  stepGround,
  zoomLabel,
} from '../src/features/terrain/controls.ts';
import {
  adjustScore,
  correctScore,
  moveTo,
  editHole,
  startRound,
  totals,
} from '../src/features/play/golf.ts';
import { decode, initialProgress } from '../src/services/progress.ts';

test('GPS ball framing keeps the player and flag clear of controls and preserves ground picking', () => {
  for (const [width, height, top] of [
    [320, 312, 0],
    [375, 350, 20],
    [430, 630, 59],
  ] as const) {
    for (const card of cards)
      for (const hole of mapHoles(card))
        for (const fraction of [0, 0.5, 0.8, 0.95]) {
          const ball = along(hole, fraction);
          const pose = gpsBallView(hole, ball, hole.pin, width, height, top);
          const frame = cameraFrame(pose, width, height, top);
          const player = frame.project(ball),
            flag = frame.project(hole.pin);
          assert.ok(player.visible && flag.visible);
          assert.ok(player.y < height - 90 && flag.y >= top + 99);
          const hit = frame.pick(player.x, player.y);
          assert.ok(hit && separation(ball, hit) < 1);
        }
  }
});

test('five-yard aim controls use the same shot plane and bounds as the aerial', () => {
  assert.equal(adjustmentDirection('activate'), undefined);
  assert.equal(adjustmentDirection('increment'), 'forward');
  assert.equal(adjustmentDirection('decrement'), 'back');
  assert.equal(adjustmentDirection('right'), 'right');
  const target = { x: 0, y: 290 };
  const next = stepAim(target, 384, 'forward');
  assert.deepEqual(next, { x: 0, y: 295 });
  assert.equal(shotDistances(tee, next, { x: 0, y: 384 }).left, 89);
  assert.deepEqual(stepAim(next, 384, 'back'), target);
  assert.deepEqual(stepAim({ x: 59, y: 383 }, 384, 'right'), { x: 60, y: 383 });
  assert.deepEqual(stepAim({ x: -57, y: 0 }, 384, 'left'), { x: -60, y: 0 });
  assert.deepEqual(stepAim(tee, 384, 'back'), tee);
  assert.equal(stepAim({ x: 12, y: 381 }, 384, 'forward').y, 384);
});

test('map steps respect the selected axis, edge and distance without moving the original endpoint', () => {
  const h = holes[0]!;
  const origin = { x: 250, z: 300 };
  const north = stepGround(h.land, origin, 0, 'forward', 25);
  assert.deepEqual(north, { x: 250, z: 277.14 });
  const east = stepGround(h.land, origin, Math.PI / 2, 'forward');
  assert.deepEqual(east, stepGround(h.land, origin, 0, 'right'));
  assert.ok(Math.abs(separation(origin, east) - 4.572) < 0.0001);
  const left = stepGround(h.land, origin, h.bearing, 'left');
  assert.ok(separation(stepGround(h.land, left, h.bearing, 'right'), origin) < 0.0001);
  assert.equal(stepGround(h.land, { x: 1, z: 0 }, 0, 'left').x, 0);
  assert.equal(
    stepGround(h.land, { x: 1, z: h.land.area.depth - 1 }, 0, 'back').z,
    h.land.area.depth,
  );
  assert.deepEqual(origin, { x: 250, z: 300 });
});

test('the camera value describes relative zoom and follows the bounded camera range', () => {
  const start = preset(holes[0]!, 'Hole');
  assert.equal(zoomLabel(start.range, start.range), 'Zoom 100 percent');
  assert.equal(
    zoomLabel(start.range, bounded({ ...start, range: start.range * 0.72 }).range),
    'Zoom 139 percent',
  );
  assert.equal(zoomLabel(56, bounded({ ...start, range: 2 }).range), 'Zoom 200 percent');
});

test('tapping a GPS green through the ruler inspects it without replacing the layup', () => {
  const target = { x: 150, y: 108 };
  for (const [dx, dy] of [
    [13, -20],
    [17, -26],
    [18, -27],
    [20, -31],
    [22, -33],
    [0, 0],
  ] as const) {
    const green = { x: target.x + dx, y: target.y + dy };
    assert.equal(rulerTap(green, target, green, 'center'), 'inspect');
    assert.equal(rulerTap({ x: green.x + 1, y: green.y + 1 }, target, green, 'center'), 'inspect');
    if (dx) assert.equal(rulerTap(target, target, green, 'center'), 'hold');
  }
});

test('ruler taps keep the near side of the ring, free ground and Scout flag distinct', () => {
  const target = { x: 120, y: 100 };
  const green = { x: 150, y: 100 };
  // Projecting a drag back onto the green can leave a subpixel offset.
  assert.equal(rulerTap(target, target, { x: 120.1, y: 99.9 }, 'center'), 'inspect');
  assert.equal(rulerTap({ x: 121, y: 100 }, target, { x: 120.1, y: 99.9 }, 'flag'), 'inspect');
  assert.equal(rulerTap({ x: 133, y: 100 }, target, green, 'center'), 'hold');
  assert.equal(rulerTap({ x: 137, y: 100 }, target, green, 'center'), 'inspect');
  assert.equal(rulerTap({ x: 93, y: 100 }, target, green, 'center'), 'place');
  assert.equal(rulerTap({ x: 129, y: 78 }, target, null, 'flag'), 'place');
  assert.equal(rulerTap({ x: 129, y: 78 }, target, target, 'flag'), 'inspect');
});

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

test('green contours follow the close camera and stay off on coarse terrain', () => {
  for (const card of cards) {
    for (const hole of mapHoles(card)) {
      const green = preset(hole, 'Green');
      assert.equal(greenRelief(green, hole), 1);
      assert.equal(greenRelief({ ...green, range: 150 }, hole), 0);
      assert.equal(greenRelief({ ...green, focus: hole.tee }, hole), 0);
      assert.equal(greenRelief({ ...green, range: 102.5 }, hole), 0.5);
      assert.equal(greenRelief(preset(hole, 'Player', hole.pin), hole), 0);
      assert.equal(greenRelief(green, { ...hole, green: undefined }), 0);
      assert.equal(greenRelief(green, { ...hole, land: { ...hole.land, detail: undefined } }), 0);
      for (const p of hole.boundary) assert.ok(separation(p, hole.pin) < 25);
    }
  }
});

test('Green camera fits the putting surface between the map controls in Scout and play', () => {
  for (const [width, height, top, playing] of [
    [320, 292, 0, true],
    [393, 556, 59, true],
    [430, 654, 59, true],
    [320, 480, 0, false],
    [393, 769, 0, false],
    [430, 850, 59, false],
  ] as const) {
    for (const hole of cards.flatMap(mapHoles)) {
      const camera = greenView(hole, width, height, top, playing);
      assert.equal(greenRelief(camera, hole), 1);
      const { project } = cameraFrame(camera, width, height, top);
      for (const p of hole.boundary) {
        const { x, y, visible } = project(p);
        assert.ok(visible && x >= 60 && x <= width - 60);
        assert.ok(y >= top + 60 && y <= height - (playing ? 30 : 100));
      }
    }
  }
});

test('Player keeps the ball visible and the eye above the tee on all published holes', () => {
  for (const hole of cards.flatMap(mapHoles)) {
    const view = preset(hole, 'Player');
    for (const [width, height] of [
      [320, 337],
      [430, 820],
    ] as const) {
      const frame = cameraFrame(view, width, height);
      const x = frame.eye[0],
        y = frame.eye[1],
        z = frame.eye[2];
      assert.ok(Math.abs(y - hole.land.surfaceAt({ x, z }) - 1.75) < 0.001);
      const ball = frame.project(hole.tee);
      assert.ok(ball.visible && ball.x > 54 && ball.x < width - 54);
      assert.ok(ball.y > 100 && ball.y < height - 70);
      const hit = frame.pick(ball.x, ball.y);
      assert.ok(hit && separation(hit, hole.tee) < 0.1);
      const flag = frame.project(hole.pin);
      assert.ok(flag.visible && flag.y > 85 && flag.y < ball.y);
    }
  }
});

test('low Tee and Ball cameras clear the view to the golfer through the flyover return', () => {
  const hole = holes[15]!;
  const ball = along(hole, 0.47);
  const teeView = preset(hole, 'Tee');
  const frame = (camera: typeof teeView) => cameraFrame(camera, 393, 770);
  for (const stop of ['Tee', 'Ball'] as const) {
    const { eye, sightX, sightZ } = frame(preset(hole, stop, ball));
    const origin = stop === 'Tee' ? hole.tee : ball;
    assert.ok(Math.abs(eye[0] + sightX - origin.x) < 0.001);
    assert.ok(Math.abs(eye[2] + sightZ - origin.z) < 0.001);
  }
  const away = frame({ ...teeView, focus: hole.pin });
  assert.deepEqual([away.sightX, away.sightZ], [0, 0]);
  const high = frame({ ...teeView, pitch: 60 * degrees });
  assert.deepEqual([high.sightX, high.sightZ], [0, 0]);
  const player = preset(hole, 'Player');
  const opening = overview(hole, 393, 770, 54);
  const sample = flyover(hole, player, opening);
  for (const camera of [opening, player, preset(hole, 'Green')]) {
    const { sightX, sightZ } = frame(camera);
    assert.deepEqual([sightX, sightZ], [0, 0]);
  }
  const landing = frame(sample(0.99999));
  assert.ok(Math.abs(landing.sightX - frame(teeView).sightX) < 1);
  assert.ok(Math.abs(landing.sightZ - frame(teeView).sightZ) < 1);
});

test('Player faces the chosen layup, changes lens on zoom and leaves a flyover at the tee', () => {
  const hole = holes[0]!;
  const ball = along(hole, 0.24),
    target = along(hole, 0.61);
  const player = preset(hole, 'Player', ball, target);
  const frame = cameraFrame(player, 393, 670);
  const projected = frame.project(target);
  assert.ok(projected.visible && Math.abs(projected.x - 196.5) < 10);
  const closer = bounded({ ...player, range: player.range / 2 });
  const zoomed = cameraFrame(closer, 393, 670);
  assert.deepEqual(zoomed.eye, frame.eye);
  assert.ok(zoomed.project(ball).x < frame.project(ball).x);
  const turn = cameraGesture(player, pair(100, 200, 200, 200), 670).update(
    pair(150, 150, 150, 250),
  )!;
  assert.deepEqual(turn.focus, ball);
  assert.notEqual(turn.yaw, player.yaw);
  const opening = overview(hole, 393, 670, 54);
  const sample = flyover(hole, player, opening);
  assert.deepEqual(sample(0), player);
  assert.deepEqual(sample(1), preset(hole, 'Tee'));
  for (const t of [0.01, 0.05, 0.099]) {
    const camera = cameraFrame(sample(t), 393, 670);
    assert.ok([...camera.matrix].every(Number.isFinite));
  }
});

const finger = (pageX: number, pageY: number, identifier = 1) => ({ pageX, pageY, identifier });
const pair = (x: number, y: number, u: number, v: number) => [finger(x, y), finger(u, v, 2)];

test('drag pans and two fingers tilt, twist and zoom without a mode switch', () => {
  const base = preset(holes[8]!, 'Hole');
  const start = pair(100, 200, 200, 200);
  const moved = cameraGesture(base, [finger(100, 120)], 700).update([finger(154, 150)])!;
  assert.notDeepEqual(moved.focus, base.focus);
  assert.equal(moved.pitch, base.pitch);
  assert.equal(moved.yaw, base.yaw);
  assert.equal(moved.range, base.range);
  const tilt = cameraGesture(base, start, 700).update(pair(100, 160, 202, 161))!;
  assert.ok(tilt.pitch < base.pitch);
  assert.deepEqual(tilt.focus, base.focus);
  assert.equal(tilt.yaw, base.yaw);
  assert.equal(tilt.range, base.range);
  const twist = cameraGesture(base, start, 700).update(pair(150, 150, 150, 250).reverse())!;
  assert.deepEqual(twist.focus, base.focus);
  assert.equal(twist.pitch, base.pitch);
  assert.equal(twist.range, base.range);
  assert.equal(twist.yaw, base.yaw - Math.PI / 2);
  const zoom = cameraGesture(base, start, 700).update(pair(50, 200, 250, 200))!;
  assert.equal(zoom.range, base.range / 2);
  assert.equal(zoom.pitch, base.pitch);
  const asymmetric = cameraGesture(base, pair(80, 100, 80, 200), 700).update(
    pair(80, 100, 80, 300),
  )!;
  assert.equal(asymmetric.pitch, base.pitch);
  assert.equal(asymmetric.range, base.range / 2);
  const overhead = cameraGesture(base, start, 700, true).update(pair(50, 160, 250, 160))!;
  assert.notDeepEqual(overhead.focus, base.focus);
  assert.equal(overhead.pitch, base.pitch);
  assert.equal(overhead.yaw, base.yaw);
  assert.equal(overhead.range, base.range / 2);
});

test('camera ignores pinch jitter, a collapsed pair and accidental third fingers', () => {
  const base = preset(holes[3]!, 'Hole');
  const gesture = cameraGesture(base, pair(100, 200, 200, 200), 640);
  const steady = gesture.update(pair(99, 202, 201, 199))!;
  assert.deepEqual(steady, base);
  const zoom = gesture.update(pair(120, 200, 180, 200))!;
  assert.ok(zoom.range > base.range);
  assert.equal(gesture.update(pair(150, 200, 150, 200)), undefined);
  assert.equal(gesture.update([...pair(150, 200, 150, 200), finger(300, 120, 3)]), undefined);
  assert.equal(gesture.update(pair(60, 150, 190, 150)), undefined);
  const tilt = gesture.update(pair(60, 180, 190, 180))!;
  assert.equal(tilt.range, zoom.range);
  assert.ok(tilt.pitch > zoom.pitch);
  assert.equal(gesture.isTap(finger(100, 200), 120), false);
});

test('finger changes preserve the last camera pose and never place a shot or ruler point', () => {
  const base = preset(holes[8]!, 'Hole');
  const touch = cameraGesture(base, [finger(100, 200)], 700);
  assert.equal(touch.update([finger(101, 201)]), undefined);
  assert.equal(touch.isTap(finger(101, 201), 80), true);
  const pan = touch.update([finger(140, 200)])!;
  assert.equal(touch.update(pair(140, 200, 220, 200)), undefined);
  const tilt = touch.update(pair(140, 230, 220, 230))!;
  assert.deepEqual(tilt.focus, pan.focus);
  assert.ok(tilt.pitch > pan.pitch);
  assert.equal(touch.update([finger(220, 230, 2)]), undefined);
  const again = touch.update([finger(220, 280, 2)])!;
  assert.notDeepEqual(again.focus, pan.focus);
  assert.equal(again.pitch, tilt.pitch);
  assert.equal(touch.isTap(finger(100, 200), 190), false);
  const quick = cameraGesture(base, [finger(100, 200)], 700);
  quick.update(pair(100, 200, 200, 200));
  quick.update([finger(100, 200)]);
  assert.equal(quick.isTap(finger(100, 200), 90), false);
});

test('flight and reset keep a usable camera', () => {
  const h = holes[8]!,
    base = preset(h, 'Hole');
  assert.equal(bounded({ ...base, pitch: 99 }).pitch, 86 * degrees);
  assert.ok(
    Math.abs(transition(base, { ...base, yaw: 2 * Math.PI + base.yaw }, 0.5).yaw - base.yaw) <
      1e-12,
  );
  assert.ok(separation(flight(h, 1).focus, h.pin) < 1e-5);
  assert.ok(separation(flight(h, 0).focus, base.focus) < 1e-5);
});

test('a flyover visits the green and returns to the tee even when started at the ball', () => {
  for (const hole of cards.flatMap(mapHoles)) {
    const start = preset(hole, 'Ball', along(hole, 0.52));
    const sample = flyover(hole, start, overview(hole, 375, 667, 20));
    assert.deepEqual(sample(0), start);
    assert.deepEqual(sample(0.95), preset(hole, 'Green'));
    const returning = sample(0.99);
    assert.ok(separation(returning.focus, hole.tee) < separation(hole.pin, hole.tee));
    assert.ok(separation(returning.focus, hole.pin) > 0);
    assert.deepEqual(sample(1), preset(hole, 'Tee'));
  }
});

test('a Scout tap stays on the same ground through panel changes, camera gestures and 2D', () => {
  const hole = holes[0]!;
  const { fitHeight, canvasHeight } = roundViewport(852, 0, 1);
  const opening = overview(hole, 393, fitHeight, 0);
  const frame = (camera: typeof opening) => cameraFrame(camera, 393, fitHeight, 0, canvasHeight);
  const mark = frame(opening).pick(196, 332)!;
  const measured = measureShot(hole, hole.tee, mark, []);
  // Map, distance bar, expanded layups on a 393 x 852 display.
  for (const crop of [768, 667, 543]) {
    const view = cameraFrame(opening, 393, fitHeight, 0, crop);
    const p = view.project(mark);
    assert.ok(Math.hypot(p.x - 196, p.y - 332) < 0.1);
    assert.ok(separation(view.pick(p.x, p.y)!, mark) < 0.05);
  }
  const pan = cameraGesture(opening, [finger(104, 258)], fitHeight).update([finger(120, 278)])!;
  const center = frame(pan).project(mark);
  const zoom = cameraGesture(pan, pair(center.x, center.y, 288, center.y), fitHeight);
  const rotated = zoom.update(pair(center.x - 18, center.y + 12, 302, center.y + 36))!;
  assert.ok(rotated.range < pan.range && rotated.yaw !== pan.yaw && rotated.pitch !== pan.pitch);
  const screen = frame(rotated).project(mark);
  const point = frame(rotated).pick(screen.x, screen.y)!;
  assert.ok(separation(point, mark) < 0.05);
  const flat = overheadFrame(hole, 393, fitHeight, 0);
  assert.deepEqual(measureShot(hole, hole.tee, flat.pick(flat.project(point)), []), measured);
});

test('opening more terrain below the panel keeps the ball, layup and pin in the same pixels', () => {
  for (const [width, screen, top, bottom, scale] of [
    [320, 568, 0, 0, 1],
    [375, 667, 20, 0, 1.35],
    [393, 852, 59, 34, 1],
    [430, 932, 59, 34, 1.2],
  ] as const) {
    const { fitHeight, canvasHeight } = roundViewport(screen, bottom, scale);
    assert.ok(fitHeight > 0 && fitHeight < canvasHeight && canvasHeight <= screen);
    for (const hole of holes) {
      const target = along(hole, 0.64);
      const opening = overview(hole, width, fitHeight, top);
      for (const pose of [
        opening,
        { ...opening, yaw: opening.yaw + 0.27 },
        greenView(hole, width, fitHeight, top, true),
        preset(hole, 'Tee'),
        preset(hole, 'Player'),
      ]) {
        const original = cameraFrame(pose, width, fitHeight, top);
        const extended = cameraFrame(pose, width, fitHeight, top, canvasHeight);
        assert.equal(extended.height, canvasHeight);
        for (const point of [hole.tee, target, hole.pin]) {
          const a = original.project(point);
          const b = extended.project(point);
          assert.equal(b.visible, a.visible);
          assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 0.1);
          const first = original.pick(a.x, a.y);
          const second = extended.pick(a.x, a.y);
          if (first) assert.ok(second && separation(first, second) < 0.1);
        }
      }
    }
  }
});

test('golfer scale is bounded on maps and gives short shots room', () => {
  const full = { width: 430, height: 800, flat: false, ball: { x: 210, y: 400 } };
  assert.equal(golferSize(full), 54);
  assert.equal(golferSize({ ...full, flat: true }), 44);
  assert.equal(golferSize({ ...full, width: 320, height: 292 }), 41);
  assert.equal(golferSize({ ...full, target: full.ball }), 30);
  assert.equal(golferSize({ ...full, pin: { x: 210, y: 380 } }), 36);
  assert.ok(golferSize({ ...full, width: 1024, height: 1420 }) <= 54);
});

test('the golfer keeps the clubhead beside the projected ball at either edge', () => {
  for (const width of [320, 393, 430]) {
    for (const size of [55, 59, 86]) {
      for (const x of [0, 44, width / 2, width - 44, width]) {
        const ball = { x, y: 255 };
        const { left, top, flip } = golferPlacement({ ball, size, width });
        const right = left + size * 0.8;
        assert.ok(left >= 0 && right <= width);
        assert.ok(Math.abs((flip ? left - x : x - right) - 6) < 0.01);
        assert.ok(Math.abs(top + size * 0.92 - ball.y) < 0.01);
      }
    }
  }
});

test('a nearby flag or landing marker moves the golfer illustration when there is room', () => {
  const anchor = { ball: { x: 150, y: 220 }, size: 86, width: 320 };
  const nearby = { x: 108, y: 177 };
  assert.equal(golferPlacement({ ...anchor, pin: nearby }).flip, true);
  assert.equal(golferPlacement({ ...anchor, target: nearby }).flip, true);
  assert.equal(golferPlacement({ ...anchor, pin: { x: 103, y: 65 } }).flip, false);
  assert.equal(golferPlacement({ ...anchor, pin: { x: 178, y: 171 } }).flip, false);
  assert.equal(golferPlacement({ ...anchor, width: 200, pin: nearby }).flip, false);
  assert.deepEqual(anchor.ball, { x: 150, y: 220 });
});

test('club artwork follows the bag and falls back to an iron for Scout and custom names', () => {
  for (const club of ['Driver', '3-wood', '4-hybrid']) assert.equal(clubShape(club), 'wood');
  for (const club of ['7-iron', 'Sand wedge', 'Custom', undefined])
    assert.equal(clubShape(club), 'iron');
  assert.equal(clubShape('Putter'), 'putter');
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

for (const card of cards)
  test(card.version + ' has terrain, water, buildings and trees with valid triangles', () => {
    const land = mapHoles(card)[0]!.land;
    const { vertices, indices } = terrain(land);
    assert.ok(vertices.every(Number.isFinite));
    assert.equal(vertices.length % 6, 0);
    assert.equal(indices.length % 3, 0);
    assert.ok(indices.every((index) => index < vertices.length / 6));
    assert.ok(indices.at(-1)! > 0);
    const materials = new Set<number>();
    for (let i = 0; i < vertices.length; i += 6) {
      const tag = vertices[i + 3]!;
      if (tag >= 0) continue;
      materials.add(Math.floor(-tag));
      if (tag === -2) {
        const y = land.displayHeightAt({ x: vertices[i]!, z: vertices[i + 2]! });
        assert.ok(Math.abs(vertices[i + 1]! - y - 0.12) < 0.005);
      }
    }
    for (const tag of [2, 3, 4, 5, 6, 9]) assert.ok(materials.has(tag), 'Missing material ' + tag);
  });

test('a dropped move event or a long hold cannot turn a camera change into a tap', () => {
  const start = contact([{ pageX: 120, pageY: 200 }]);
  assert.equal(isMapTap(start, { pageX: 121, pageY: 203 }, 120), true);
  assert.equal(isMapTap(start, { pageX: 155, pageY: 203 }, 120), false);
  assert.equal(isMapTap(start, { pageX: 120, pageY: 200 }, 750), false);
});

test('overlapping hit areas keep the flag and off-green landing ring distinct', () => {
  assert.deepEqual(localTap({ locationX: 0, locationY: 42 }), { x: 0, y: 42 });
  assert.deepEqual(localTap({ offsetX: 18, offsetY: 46 }), { x: 18, y: 46 });
  assert.equal(localTap({}), null);
  const flag = { x: 160, y: 110 };
  const aim = { x: 161, y: 121 };
  assert.equal(prefersFlag(aim, flag, aim), false);
  assert.equal(prefersFlag(flag, flag, aim), true);
  assert.equal(prefersFlag({ x: 171, y: 89 }, flag, aim), true);
  assert.equal(prefersFlag({ x: 160, y: 124 }, flag, aim), false);
  assert.equal(inLandingZone({ x: 193, y: 121 }, aim, 35, 22), true);
  assert.equal(inLandingZone({ x: 193, y: 142 }, aim, 35, 22), false);
});

test('demo target, leave and direct distances stay independent on side misses and after shots', () => {
  const pin = { x: 0, y: 384 };
  assert.deepEqual(shotDistances(tee, { x: 0, y: 290 }, pin), { shot: 290, left: 94, direct: 384 });
  const ball = { x: 30, y: 344 };
  assert.deepEqual(shotDistances(ball, pin, pin), { shot: 50, left: 0, direct: 50 });
  assert.deepEqual(shotDistances(ball, { x: 0, y: 344 }, pin), { shot: 30, left: 40, direct: 50 });
});

test('whole-course cameras preserve zoom and center on square and rectangular maps', () => {
  for (const card of cards) {
    const { land } = mapHoles(card)[0]!;
    const { width, depth } = land.area;
    const focus = { x: width / 2, z: depth / 2 };
    const range = Math.max(width, depth) * 0.85;
    const camera = bounded({ land, wholeCourse: true, focus, range, yaw: 0, pitch: 50 * degrees });
    assert.equal(camera.range, range);
    assert.equal(bounded({ ...camera, range: range * 1.1 }).range, range * 1.1);
    const frame = cameraFrame(camera, 375, 375);
    const center = frame.pick(187.5, 187.5);
    assert.ok(center && separation(center, focus) < 0.1);
    assert.equal(bounded({ ...camera, wholeCourse: false }).range, 680);
  }
});

test('the projected pin and a custom aim survive opening the panel and changing camera angles', () => {
  for (const card of cards)
    mapHoles(card).forEach((hole, i) => {
      const yards = holesFor(card)[i]!.yards;
      const target = { x: 10, y: yards * 0.65 },
        pin = { x: 0, y: yards };
      const original = shotDistances(tee, target, pin);
      for (const [width, height, top] of [
        [320, 337, 0],
        [393, 594, 59],
        [393, 680, 59],
        [430, 800, 59],
      ] as const) {
        const base = overview(hole, width, height, top);
        const tilted = { ...base, yaw: base.yaw + 0.24, pitch: base.pitch - 5 * degrees };
        for (const pose of [base, tilted, preset(hole, 'Ball'), preset(hole, 'Tee')]) {
          const frame = cameraFrame(pose, width, height, top);
          const flag = frame.project(hole.pin);
          assert.ok(flag.visible && flag.y > top + 55 && flag.y < height - 65);
          const picked = frame.pick(flag.x, flag.y);
          assert.ok(picked && separation(picked, hole.pin) < 0.3);
          const aim = frame.project(toGround(hole, target, yards));
          const ground = frame.pick(aim.x, aim.y);
          assert.ok(ground);
          const restored = toDemo(hole, ground, yards);
          assert.ok(Math.hypot(target.x - restored.x, target.y - restored.y) < 0.4);
          const result = shotDistances(tee, restored, pin);
          assert.ok(
            Math.abs(result.shot - original.shot) <= 1 &&
              Math.abs(result.left - original.left) <= 1,
          );
        }
      }
    });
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
