import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catalog, findCourses, milesBetween, previewUrl } from '../src/features/courses/catalog.ts';
import { holePreview } from '../src/features/courses/holePreview.ts';
import { mapHoles, siteHoles, separation, earthUrl } from '../src/features/terrain/land.ts';
import { cameraFrame, degrees, preset } from '../src/features/terrain/camera.ts';
import { aimingMap } from '../src/features/terrain/overhead.ts';
import {
  canChooseEleven,
  chooseEleven,
  courseFor,
  startRound,
  editHole,
} from '../src/features/play/golf.ts';
import { forecast } from '../src/features/play/forecast.ts';
import {
  defaultCard,
  indianCard,
  tiburonCard,
  nines,
  stoneCard,
  runCard,
  routeCard,
  taraCard,
  goodmanCard,
  cards,
  ashlandCard,
  quarryCard,
  riverCard,
  bayCard,
  bensonCard,
  willowCard,
  teesFor,
  selectCard,
  tees,
  layout,
  isCard,
} from '../src/features/play/yardages.ts';
import { decode, initialProgress } from '../src/services/progress.ts';
import { availableClubs, validBag, recommendClub } from '../src/features/play/bag.ts';
import { golfer } from '../src/data/mock.ts';

test('Tara Hills matches Nebraska Golf Association par, 72 tee lengths and totals', () => {
  const [pars, ...columns] = [
    [4, 4, 3, 5, 3, 4, 4, 4, 4, 4, 4, 5, 3, 4, 3, 4, 4, 4, 35, 35, 70],
    [
      368, 385, 165, 503, 160, 405, 325, 385, 339, 387, 341, 513, 201, 378, 160, 387, 385, 373,
      3035, 3125, 6160,
    ],
    [
      328, 367, 148, 465, 145, 382, 300, 360, 315, 351, 295, 487, 176, 349, 138, 347, 343, 337,
      2810, 2823, 5633,
    ],
    [
      301, 352, 140, 445, 135, 379, 294, 345, 306, 330, 248, 350, 170, 339, 120, 315, 330, 326,
      2697, 2528, 5225,
    ],
    [
      276, 343, 135, 429, 127, 375, 289, 330, 295, 320, 240, 339, 137, 278, 76, 300, 300, 290, 2599,
      2280, 4879,
    ],
  ] as const;
  tees.forEach((tee, i) => {
    const card = { ...taraCard, tee };
    const expected = columns[i]!;
    const { holes, par, yards } = layout(18, card);
    assert.deepEqual(
      holes.map((h) => h.yards),
      expected.slice(0, 18),
    );
    assert.deepEqual(
      holes.map((h) => h.par),
      pars.slice(0, 18),
    );
    assert.equal(par, 70);
    assert.equal(yards, expected[20]);
    assert.equal(layout(9, card).yards, expected[18]);
    assert.equal(yards - layout(9, card).yards, expected[19]);
  });
});
test('Tara Hills stays independent through storage, alternate 11 and same-hole forecasts', () => {
  const active = startRound(18, '2026-12-19', taraCard);
  assert.equal(canChooseEleven(active), false);
  assert.equal(chooseEleven(active, true), active);
  assert.equal(isCard({ ...taraCard, short11: true }), false);
  assert.equal(courseFor(active.card).name, 'Tara Hills');
  const saved = JSON.stringify({ ...initialProgress, active });
  assert.deepEqual(decode(saved).active, active);
  assert.throws(() => decode(saved.replace('tara-hills-2026', 'unknown')));
  const other = Array.from({ length: 5 }, (_, n) =>
    editHole(startRound(9, '2026-12-0' + (n + 1)), { fairway: true }),
  );
  assert.equal(forecast(other, active, 'fairway').specific, false);
  assert.equal(forecast(other, { ...active, card: defaultCard }, 'fairway').specific, true);
});
test('search and optional device sorting keep playable courses and preview-only sites distinct', () => {
  assert.equal(catalog.length, new Set(catalog.map((s) => s.id)).size);
  assert.deepEqual(
    findCourses('').map((r) => r.site.card),
    [
      ashlandCard,
      bayCard,
      bensonCard,
      defaultCard,
      runCard,
      goodmanCard,
      quarryCard,
      riverCard,
      stoneCard,
      taraCard,
      indianCard,
      tiburonCard,
      willowCard,
    ],
  );
  assert.equal(findCourses('  hills TARA  ')[0]?.site.card, taraCard);
  assert.equal(findCourses('nowhere here').length, 0);
  const near = { latitude: 41.17257, longitude: -96.05325 };
  const results = findCourses('', near);
  assert.equal(results[0]!.site.card, taraCard);
  assert.equal(results[0]!.miles, 0);
  assert.ok(results.every(({ miles }, i) => i === 0 || miles! >= results[i - 1]!.miles!));
  const eagle = catalog.find((s) => s.card === defaultCard)!;
  assert.ok(Math.abs(milesBetween(eagle, near) - 3.16) < 0.1);
  const johnny = findCourses('Johnny Goodman')[0]!.site;
  assert.equal(johnny.holes, undefined);
  assert.equal(johnny.card, goodmanCard);
  for (const zoom of [false, true]) {
    const url = new URL(previewUrl(johnny, zoom));
    assert.equal(url.host, 'basemap.nationalmap.gov');
    assert.ok(!url.href.includes(String(near.longitude)));
  }
});
test('every online hole preview fits the rotated image with a visible tee and green', () => {
  const ids = new Set<number>();
  for (const { holes } of catalog) {
    if (!holes) continue;
    assert.ok(holes.length === 9 || holes.length === 18 || holes.length === 27);
    for (const points of holes) {
      const { way, path, uri, earth } = holePreview(points);
      assert.ok(way && !ids.has(way));
      ids.add(way);
      assert.ok(
        path.length >= 2 && path.every(({ x, y }) => x > 36 && x < 364 && y > 36 && y < 364),
      );
      assert.ok(path[0]!.y > path.at(-1)!.y);
      assert.ok(Math.abs(path[0]!.x - path.at(-1)!.x) < 1e-6);
      assert.equal(new URL(uri).host, 'basemap.nationalmap.gov');
      assert.equal(new URL(earth).host, 'earth.google.com');
    }
  }
  assert.equal(ids.size, 828);
});
test('all maps fit doglegs and undo aim on all playable holes across phone sizes', () => {
  for (const card of [
    ...cards,
    ...cards.flatMap((card) =>
      nines(card)
        .slice(1)
        .map((nine) => routeCard(card, nine)),
    ),
  ]) {
    const holes = mapHoles(card);
    const expected = card.version === runCard.version ? 9 : 18;
    assert.equal(new Set(holes.map((h) => h.green)).size, expected);
    assert.equal(new Set(holes.map(earthUrl)).size, expected);
    holes.forEach((hole, i) => {
      const yards = layout(18, card).holes[i]!.yards;
      for (const [width, height, top] of [
        [320, 365, 20],
        [393, 600, 59],
        [430, 780, 59],
      ] as const) {
        const view = aimingMap(hole, width, height, top, yards);
        for (const point of hole.path) {
          const screen = view.frame.project(point);
          assert.ok(
            screen.x > 54 && screen.x < width - 54 && screen.y > top + 62 && screen.y < height - 65,
          );
          assert.ok(separation(view.frame.pick(screen), point) < 1e-6);
        }
        for (let n = 0; n <= 20; n++)
          for (const x of [-60, 0, 60]) {
            const y = (yards * n) / 20;
            const result = view.unproject(view.project({ x, y }));
            assert.ok(Math.hypot(x - result.x, y - result.y) < 1e-5);
          }
      }
    });
  }
});
test('green anchors survive 360° orbits and pitch changes, including Eagle Hills 7', () => {
  assert.equal(mapHoles(defaultCard)[6]!.green, 1227473406);
  for (const card of cards)
    for (const h of siteHoles(card)) {
      const pose = preset(h, 'Green');
      for (let n = 0; n < 12; n++)
        for (const tilt of [18, 24, 55, 86]) {
          const frame = cameraFrame(
            { ...pose, yaw: pose.yaw + n * 30 * degrees, pitch: tilt * degrees },
            393,
            734,
          );
          const p = frame.project(h.pin);
          const picked = frame.pick(p.x, p.y);
          assert.ok(p.visible && picked && separation(picked, h.pin) < 0.15);
        }
    }
});
test('a full bag offers unused replacements and keeps unknown carries out of recommendations', () => {
  const bag = golfer.clubs.map(({ name }) => ({ name, yards: null }));
  assert.equal(bag.length, 14);
  assert.equal(bag.at(-1)?.name, 'Putter');
  assert.equal(validBag(golfer.clubs), true);
  assert.deepEqual(decode(JSON.stringify({ ...initialProgress, bag })).bag, bag);
  assert.equal(recommendClub(bag, 25).yards, null);
  assert.equal(recommendClub([...bag.slice(1), { name: 'Driver', yards: 235 }], 205).yards, 235);
  const all = availableClubs([]).flatMap(({ names }) => names);
  assert.ok(bag.every(({ name }) => all.includes(name)));
  const options = availableClubs(bag.map(({ name }) => name.toUpperCase())).flatMap(
    ({ names }) => names,
  );
  assert.equal(new Set(options).size, options.length);
  assert.ok(bag.every(({ name }) => !options.includes(name)));
  assert.ok(['7-wood', '3-hybrid', '4-iron', '56° wedge'].every((name) => options.includes(name)));
  assert.equal(validBag([{ name: 'Driver' }]), false);
  assert.equal(
    validBag([
      { name: 'Putter', yards: null },
      { name: 'putter', yards: 32 },
    ]),
    false,
  );
});

test('bag edits guide new shots and preserve historical club names and legacy data', () => {
  const active = editHole(startRound(9, '2026-12-18'), {
    shots: [{ club: 'Driver', landing: { x: 0, y: 259 } }],
  });
  const bag = [
    { name: 'Wedge', yards: 92 },
    { name: 'Hybrid', yards: 206 },
  ];
  const state = { ...initialProgress, active, bag };
  assert.deepEqual(decode(JSON.stringify(state)), state);
  assert.equal(recommendClub(bag, 201).name, 'Hybrid');
  assert.equal(recommendClub(bag, 25).name, 'Wedge');
  assert.equal(recommendClub(golfer.clubs, 412).yards, 290);
  assert.equal(recommendClub(golfer.clubs, 180).yards, 185);
  assert.equal(decode(JSON.stringify({ ...initialProgress, active })).bag, undefined);
  for (const bad of [
    null,
    [],
    [null],
    {},
    [{ name: '', yards: 45 }],
    [...bag, { name: 'WEDGE', yards: 88 }],
    Array.from({ length: 15 }, (_, i) => ({ name: String(i), yards: 200 })),
    ...[0, -1, 1.5, 501, '180'].map((yards) => [{ name: 'Club', yards }]),
  ]) {
    assert.equal(validBag(bad), false);
    assert.throws(() => decode(JSON.stringify({ ...state, bag: bad })));
  }
});

test('Johnny Goodman matches each Nebraska Golf Association hole and both nines', () => {
  const [pars, ...columns] = [
    [4, 5, 4, 3, 4, 4, 3, 5, 4, 4, 5, 4, 3, 4, 4, 5, 3, 4, 36, 36, 72],
    [
      375, 537, 387, 193, 434, 400, 160, 540, 429, 393, 499, 395, 203, 410, 416, 577, 138, 442,
      3455, 3473, 6928,
    ],
    [
      349, 514, 365, 172, 410, 375, 145, 519, 409, 361, 473, 372, 178, 394, 396, 557, 122, 411,
      3258, 3264, 6522,
    ],
    [
      329, 410, 339, 142, 377, 324, 130, 492, 374, 350, 452, 356, 154, 332, 286, 430, 115, 394,
      2917, 2869, 5786,
    ],
    [
      270, 380, 320, 118, 320, 304, 121, 395, 275, 254, 337, 316, 105, 235, 244, 395, 107, 295,
      2503, 2288, 4791,
    ],
  ] as const;
  const colors = teesFor(goodmanCard);
  assert.deepEqual(colors, ['Blue', 'White', 'Gold', 'Red']);
  colors.forEach((tee, i) => {
    const card = selectCard(goodmanCard, tee);
    const front = layout(9, card),
      full = layout(18, card);
    assert.deepEqual(
      [...full.holes.map((h) => h.par), front.par, full.par - front.par, full.par],
      pars,
    );
    assert.deepEqual(
      [...full.holes.map((h) => h.yards), front.yards, full.yards - front.yards, full.yards],
      columns[i],
    );
    const active = startRound(18, '2026-12-19', card);
    assert.deepEqual(decode(JSON.stringify({ ...initialProgress, active })).active, active);
    assert.equal(chooseEleven(active, true), active);
  });
});

test('switching courses keeps common tee colors and rejects unavailable combinations on restore', () => {
  assert.equal(selectCard(goodmanCard, 'Gold').tee, 'Gold');
  assert.deepEqual(selectCard(goodmanCard, 'Black'), goodmanCard);
  assert.deepEqual(selectCard(defaultCard, 'Blue'), defaultCard);
  for (const card of [
    { ...goodmanCard, tee: 'Black' },
    { ...goodmanCard, short11: true },
    { ...defaultCard, tee: 'Blue' },
    { ...taraCard, tee: 'Blue' },
  ]) {
    assert.equal(isCard(card), false);
    const active = { ...startRound(18, '2026-12-19', goodmanCard), card };
    assert.throws(() => decode(JSON.stringify({ ...initialProgress, active })));
  }
});
