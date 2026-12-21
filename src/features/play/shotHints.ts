import {
  mapHoles,
  separation,
  toGround,
  type Ground,
  type Land,
  type MappedHole,
} from '../terrain/land.ts';
import { scenery } from '../terrain/mesh.ts';
import { shotEnd, type DemoShot } from './golf.ts';
import { inside, nearestEdge } from '../terrain/polygon.ts';
import { edgeMargin } from './shotAccuracy.ts';
import type { ShotCount, ShotCounts } from './shortGame.ts';
import { holesFor, type Card } from './yardages.ts';

export interface ShotHints {
  lie?: 'water' | 'sand' | 'nearGreen';
  recovery?: 'chip' | 'bunker';
}

// Use the rendered shore, never a straight line between marks. A carry over
// water says nothing about where the ball came to rest.
type Triangle = [Ground, Ground, Ground];
function waterFaces(land: Land) {
  const water = scenery(land).water;
  const vertices = water.vertices.join('');
  const indices = water.indices.join('');
  const points: Ground[] = [];
  for (let i = 0; i < vertices.length; i += 7)
    points.push({
      x: parseInt(vertices.slice(i, i + 3), 36) / 10,
      z: parseInt(vertices.slice(i + 3, i + 6), 36) / 10,
    });
  const point = (i: number) => points[parseInt(indices.slice(i, i + 3), 36)]!;
  const faces: Triangle[] = [];
  for (let i = 0; i < indices.length; i += 9) faces.push([point(i), point(i + 3), point(i + 6)]);
  return faces;
}

const water = new WeakMap<Land, Triangle[]>();
export function mappedWater(land: Land) {
  const faces = water.get(land) ?? waterFaces(land);
  water.set(land, faces);
  return faces;
}
function nearWater(land: Land, p: Ground) {
  const faces = mappedWater(land);
  const margin = 4; // metres from a mapped shoreline
  return faces.some((face) => {
    const [a, b, c] = face;
    if (
      p.x < Math.min(a.x, b.x, c.x) - margin ||
      p.x > Math.max(a.x, b.x, c.x) + margin ||
      p.z < Math.min(a.z, b.z, c.z) - margin ||
      p.z > Math.max(a.z, b.z, c.z) + margin
    )
      return false;
    return inside(p, face) || nearestEdge(p, [face]).distance <= margin;
  });
}

function lieAt(hole: MappedHole, p: Ground, accuracy: number): ShotHints['lie'] {
  if (accuracy > 5 || hole.boundary.length < 3 || inside(p, hole.boundary)) return;
  const distance = nearestEdge(p, [hole.boundary]).distance;
  if (distance <= edgeMargin + accuracy) return;
  if (nearWater(hole.land, p)) return 'water';
  if (distance + accuracy > 30 * 0.9144) return;
  const sand = hole.land.bunkerEdge(p);
  if (sand > accuracy + 0.5) return 'sand';
  if (sand < -accuracy - 0.5) return 'nearGreen';
}

export function shotHints(
  hole: MappedHole,
  club: string,
  from: Ground,
  to: Ground,
  startError = 0,
  endError = 0,
) {
  const hints: ShotHints = {};
  const lie = lieAt(hole, to, endError);
  if (lie) hints.lie = lie;
  if (
    endError <= 5 &&
    !/putter/i.test(club) &&
    separation(from, to) + startError + endError <= 55 * 0.9144
  ) {
    const start = lieAt(hole, from, startError);
    if (start === 'sand') hints.recovery = 'bunker';
    if (start === 'nearGreen') hints.recovery = 'chip';
  }
  return hints;
}

export function demoHints(card: Card | undefined, index: number, shots: readonly DemoShot[]) {
  if (!card || !shots.length) return [];
  const hole = mapHoles(card)[index]!;
  const { yards } = holesFor(card)[index]!;
  let from = hole.tee;
  return shots.map((shot) => {
    const to = toGround(hole, shotEnd(shot), yards);
    const hints = shotHints(hole, shot.club, from, to);
    from = to;
    return hints;
  });
}

// Ask once per category. A landing and the next swing can describe the same
// event. Only the golfer knows the actual number of strokes.
export function shotQuestions(shots: readonly ShotHints[], counts: ShotCounts = {}) {
  const questions: { key: ShotCount; clue: string; question: string }[] = [];
  const last = shots.at(-1)?.lie;
  if (counts.penalties === undefined && shots.some((s) => s.lie === 'water'))
    questions.push({
      key: 'penalties',
      clue: 'Near water',
      question: 'Near mapped water. Any penalty strokes?',
    });
  if (
    counts.bunkerShots === undefined &&
    (last === 'sand' || shots.some((s) => s.recovery === 'bunker'))
  )
    questions.push({
      key: 'bunkerShots',
      clue: 'Greenside sand',
      question: 'Greenside sand. Bunker shot?',
    });
  if (
    counts.chips === undefined &&
    (last === 'nearGreen' || shots.some((s) => s.recovery === 'chip'))
  )
    questions.push({ key: 'chips', clue: 'Off the green', question: 'Just off the green. Chip?' });
  return questions;
}
