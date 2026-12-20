import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog, nearestCourse } from '../src/features/courses/catalog.ts';
import { courseFor, startRound, totals, moveTo, finish } from '../src/features/play/golf.ts';
import {
  layout,
  selectCard,
  teesFor,
  isCard,
  willowCard,
  bensonCard,
  bayCard,
  ashlandCard,
  riverCard,
  quarryCard,
} from '../src/features/play/yardages.ts';
import { mapHoles } from '../src/features/terrain/land.ts';
import { terrain } from '../src/features/terrain/mesh.ts';
import { decode, initialProgress } from '../src/services/progress.ts';

// Scorecard columns with OUT, IN and total. See COURSE_DATA.md for Bay Hills Red 4.
const scorecards = [
  {
    name: 'River Wilds',
    id: 483073817,
    card: riverCard,
    par: [4, 4, 5, 3, 4, 5, 3, 4, 4, 4, 4, 5, 5, 3, 4, 4, 3, 4],
    total: 72,
    tees: [
      [
        'Blue',
        [325, 384, 510, 174, 420, 526, 147, 389, 402, 408, 355, 486, 518, 155, 385, 424, 215, 339],
        3277,
        3285,
        6562,
      ],
      [
        'White',
        [316, 353, 490, 162, 411, 504, 117, 364, 384, 391, 340, 471, 503, 132, 355, 392, 175, 323],
        3101,
        3082,
        6183,
      ],
      [
        'Gold',
        [260, 315, 432, 130, 358, 418, 112, 294, 327, 322, 294, 390, 440, 110, 345, 338, 129, 290],
        2646,
        2658,
        5304,
      ],
      [
        'Red',
        [254, 309, 369, 124, 352, 418, 107, 289, 322, 317, 289, 385, 427, 110, 323, 333, 129, 284],
        2544,
        2597,
        5141,
      ],
    ],
  },
  {
    name: 'Quarry Oaks',
    id: 296308071,
    card: quarryCard,
    par: [4, 4, 4, 3, 4, 5, 4, 3, 5, 4, 3, 5, 4, 4, 3, 4, 4, 5],
    total: 72,
    tees: [
      [
        'I',
        [410, 382, 446, 176, 381, 502, 458, 208, 548, 440, 203, 569, 486, 424, 220, 443, 394, 523],
        3511,
        3702,
        7213,
      ],
      [
        'II',
        [385, 346, 406, 149, 355, 487, 396, 188, 507, 409, 173, 524, 415, 395, 183, 414, 376, 496],
        3219,
        3385,
        6604,
      ],
      [
        'III',
        [360, 317, 370, 124, 326, 431, 366, 163, 481, 392, 154, 476, 386, 361, 135, 402, 320, 471],
        2938,
        3097,
        6035,
      ],
      [
        'IV',
        [289, 275, 312, 83, 290, 342, 247, 127, 295, 260, 128, 430, 294, 270, 75, 309, 285, 410],
        2260,
        2461,
        4721,
      ],
    ],
  },
  {
    name: 'Willow Lakes',
    id: 189014298,
    card: willowCard,
    par: [4, 4, 3, 5, 4, 4, 3, 4, 5, 4, 3, 5, 5, 4, 3, 3, 4, 5],
    total: 72,
    tees: [
      [
        'Black',
        [425, 380, 166, 510, 391, 426, 194, 420, 526, 460, 192, 514, 553, 463, 174, 180, 338, 538],
        3438,
        3412,
        6850,
      ],
      [
        'Blue',
        [400, 341, 158, 485, 369, 391, 157, 380, 484, 425, 164, 475, 498, 381, 161, 152, 318, 509],
        3165,
        3083,
        6248,
      ],
      [
        'White',
        [378, 330, 128, 448, 353, 367, 140, 365, 474, 400, 149, 452, 471, 351, 147, 138, 312, 470],
        2983,
        2890,
        5873,
      ],
      [
        'Green',
        [300, 307, 122, 423, 255, 357, 123, 352, 407, 305, 138, 401, 445, 336, 141, 123, 300, 453],
        2646,
        2642,
        5288,
      ],
    ],
  },
  {
    name: 'Benson Park',
    id: 186260134,
    card: bensonCard,
    par: [4, 4, 5, 3, 4, 3, 4, 5, 4, 4, 5, 4, 3, 4, 5, 3, 4, 4],
    total: 72,
    tees: [
      [
        'Blue',
        [439, 395, 505, 178, 469, 145, 368, 478, 390, 425, 460, 364, 193, 411, 561, 158, 415, 348],
        3367,
        3335,
        6702,
      ],
      [
        'White',
        [385, 350, 484, 163, 443, 120, 368, 478, 374, 425, 460, 327, 170, 387, 532, 132, 395, 325],
        3165,
        3153,
        6318,
      ],
      [
        'Gold',
        [308, 350, 419, 148, 378, 120, 325, 451, 248, 402, 438, 284, 149, 305, 435, 132, 289, 325],
        2747,
        2759,
        5506,
      ],
      [
        'Red',
        [308, 301, 401, 148, 359, 100, 283, 438, 248, 402, 374, 260, 149, 267, 405, 103, 289, 311],
        2586,
        2560,
        5146,
      ],
    ],
  },
  {
    name: 'Bay Hills',
    id: 978566328,
    card: bayCard,
    par: [4, 4, 5, 4, 4, 5, 3, 4, 3, 5, 3, 4, 4, 4, 4, 5, 3, 4],
    total: 72,
    tees: [
      [
        'Blue',
        [360, 387, 465, 319, 385, 544, 161, 341, 229, 526, 178, 330, 374, 385, 407, 500, 181, 339],
        3191,
        3220,
        6411,
      ],
      [
        'White',
        [337, 345, 452, 303, 373, 522, 146, 318, 208, 512, 145, 320, 360, 365, 388, 465, 153, 316],
        3004,
        3024,
        6028,
      ],
      [
        'Gold',
        [315, 329, 400, 292, 346, 450, 123, 280, 160, 504, 137, 313, 343, 355, 369, 440, 126, 306],
        2695,
        2893,
        5588,
      ],
      [
        'Red',
        [285, 285, 357, 269, 295, 389, 96, 228, 139, 421, 130, 252, 323, 279, 274, 415, 111, 255],
        2343,
        2460,
        4803,
      ],
    ],
  },
  {
    name: 'Ashland',
    id: 321231225,
    card: ashlandCard,
    par: [5, 3, 5, 4, 4, 4, 4, 4, 3, 4, 3, 5, 3, 4, 3, 4, 5, 4],
    total: 71,
    tees: [
      [
        'Black',
        [439, 156, 528, 418, 346, 407, 320, 371, 179, 372, 185, 493, 166, 380, 192, 375, 501, 414],
        3164,
        3078,
        6242,
      ],
      [
        'White',
        [424, 141, 486, 404, 335, 394, 305, 359, 142, 355, 166, 481, 155, 365, 178, 358, 481, 404],
        2990,
        2943,
        5933,
      ],
      [
        'Gold',
        [390, 134, 441, 391, 330, 380, 290, 345, 130, 341, 150, 467, 100, 348, 164, 339, 459, 385],
        2831,
        2753,
        5584,
      ],
      [
        'Red',
        [312, 129, 391, 314, 323, 310, 286, 282, 126, 285, 146, 403, 100, 271, 159, 266, 390, 323],
        2473,
        2343,
        4816,
      ],
    ],
  },
] as const;

for (const { name, id, card, par, total, tees } of scorecards) {
  test(name + ' matches each published tee column and saves both round lengths', () => {
    assert.equal(courseFor(card).name, name);
    assert.deepEqual(
      teesFor(card),
      tees.map(([tee]) => tee),
    );
    assert.equal(isCard({ ...card, short11: true }), false);
    for (const [tee, column, out, back, grand] of tees) {
      const choice = selectCard(card, tee);
      assert.equal(choice.tee, tee);
      const full = layout(18, choice);
      assert.deepEqual(
        full.holes.map((h) => h.par),
        par,
      );
      assert.deepEqual(
        full.holes.map((h) => h.yards),
        column,
      );
      assert.equal(full.par, total);
      assert.equal(full.yards, grand);
      assert.equal(layout(9, choice).yards, out);
      assert.equal(full.yards - out, back);
      let round = startRound(18, '2026-12-19', choice);
      for (let i = 1; i < 18; i++) round = moveTo(round, i);
      const completed = finish(round);
      assert.equal(totals(completed).relative, 0);
      assert.equal(totals(completed).par, total);
      const active = moveTo(startRound(9, '2026-12-20', choice), 1);
      const progress = {
        ...initialProgress,
        active,
        rounds: [completed],
        profile: { name: 'Alex', home: choice },
      };
      assert.deepEqual(decode(JSON.stringify(progress)), progress);
    }
  });

  test(name + ' opens its own 18 mapped holes from the nearest result', () => {
    const site = catalog.find((s) => s.id === id)!;
    assert.equal(nearestCourse(site)?.site.card, card);
    const holes = mapHoles(site.card);
    assert.equal(holes.length, 18);
    assert.deepEqual(
      holes.map((h) => h.way),
      site.holes?.map((line) => line[0]),
    );
    assert.ok(holes.every((h) => h.green && h.boundary.length >= 3));
    const { land } = holes[0]!;
    assert.equal(land.preview, undefined);
    const { vertices, indices } = terrain(land);
    assert.ok(vertices.every(Number.isFinite));
    assert.ok(indices.every((i) => i < vertices.length / 6));
    assert.ok(vertices.length > land.gridSize ** 2 * 6);
  });
}
test('the Green tee belongs to Willow Lakes only', () => {
  assert.equal(isCard({ ...bayCard, tee: 'Green' }), false);
  assert.equal(isCard({ ...willowCard, tee: 'Red' }), false);
  assert.deepEqual(selectCard(bayCard, 'Green'), bayCard);
});
