import {
  along,
  clamp,
  heading,
  mapHoles,
  separation,
  toGround,
  type Ground,
  type Land,
  type MappedHole,
} from '../terrain/land.ts';
import { turfRings } from '../terrain/turf.ts';
import { setOutcome, type Target } from './accuracy.ts';
import { shotEnd, type DemoShot, type Score } from './golf.ts';
import { holesFor, type Card } from './yardages.ts';

export const results = ['Hit', 'Left', 'Right', 'Short', 'Long', 'Unclear'] as const;
export type Result = (typeof results)[number];
export interface ShotEstimate {
  field: Target;
  stroke: number;
  result: Result;
}

// Give close calls to the golfer. The turf geometry is simplified and quantized.
export const edgeMargin = 1.5; // metres
export function inside(p: Ground, ring: Ground[]) {
  let odd = false;
  let a = ring.at(-1)!;
  for (const b of ring) {
    if (a.z > p.z !== b.z > p.z && p.x < a.x + ((p.z - a.z) * (b.x - a.x)) / (b.z - a.z))
      odd = !odd;
    a = b;
  }
  return odd;
}

// Same even-odd fill as the course renderer, including cutouts in fairways.
function inLayer(p: Ground, rings: Ground[][]) {
  return rings.reduce((odd, ring) => inside(p, ring) !== odd, false);
}

export function nearestEdge(p: Ground, rings: Ground[][]) {
  let distance = Infinity;
  let point = p;
  for (const ring of rings) {
    let a = ring.at(-1)!;
    for (const b of ring) {
      const x = b.x - a.x,
        z = b.z - a.z;
      const t = clamp(((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1), 0, 1);
      const edge = { x: a.x + t * x, z: a.z + t * z };
      const d = separation(p, edge);
      if (d < distance) {
        distance = d;
        point = edge;
      }
      a = b;
    }
  }
  return { distance, point };
}

function miss(from: Ground, p: Ground, bearing: number): Result {
  const dx = p.x - from.x,
    dz = p.z - from.z;
  const lateral = dx * Math.cos(bearing) + dz * Math.sin(bearing);
  const forward = dx * Math.sin(bearing) - dz * Math.cos(bearing);
  if (Math.abs(lateral) > Math.abs(forward)) return lateral < 0 ? 'Left' : 'Right';
  return forward < 0 ? 'Short' : 'Long';
}

function surfaces(land: Land) {
  return {
    fairway: turfRings(land, 'fairway'),
    short: turfRings(land, 'short'),
    omit: turfRings(land, 'omit'),
  };
}
const courses = new WeakMap<Land, ReturnType<typeof surfaces>>();
function fairwayMap(hole: MappedHole) {
  const layers = courses.get(hole.land) ?? surfaces(hole.land);
  courses.set(hole.land, layers);
  // A parallel hole can be inside the aiming corridor. Only consider cuts
  // that the active route runs through, including split landing areas.
  const steps = Math.ceil(hole.length / 5);
  const path = Array.from({ length: steps + 1 }, (_, i) => along(hole, i / steps));
  const own = layers.fairway.filter((ring) => path.some((p) => inside(p, ring)));
  return { own, ...layers };
}
const maps = new WeakMap<MappedHole, ReturnType<typeof fairwayMap>>();

function drive(hole: MappedHole, p: Ground, margin = edgeMargin): Result {
  const map = maps.get(hole) ?? fairwayMap(hole);
  maps.set(hole, map);
  if (!map.own.length) return 'Unclear';
  const edge = nearestEdge(p, map.own);
  if (edge.distance <= margin) return 'Unclear';
  if (!map.own.some((ring) => inside(p, ring))) return miss(edge.point, p, hole.bearing);
  // The surface may have a bunker, a tee or an internal exclusion.
  if (!inLayer(p, map.fairway) || inLayer(p, map.short) || inLayer(p, map.omit)) return 'Unclear';
  if (
    margin > edgeMargin &&
    (nearestEdge(p, map.omit).distance <= margin || nearestEdge(p, map.short).distance <= margin)
  )
    return 'Unclear';
  return 'Hit';
}

export function landingResult(hole: MappedHole, from: Ground, point: Ground, accuracy: number) {
  const margin = edgeMargin + accuracy;
  const green: Result =
    hole.boundary.length < 3 || nearestEdge(point, [hole.boundary]).distance <= margin
      ? 'Unclear'
      : inside(point, hole.boundary)
        ? 'Hit'
        : miss(hole.pin, point, heading(from, hole.pin));
  return {
    green,
    fairway: green === 'Hit' || green === 'Unclear' ? undefined : drive(hole, point, margin),
  };
}

export function shotEstimates(
  card: Card | undefined,
  index: number,
  shots: readonly DemoShot[],
): ShotEstimate[] {
  if (!card || !shots.length) return [];
  const hole = mapHoles(card)[index]!;
  const { par, yards } = holesFor(card)[index]!;
  const results: ShotEstimate[] = [];
  const regulation = par - 2;
  let previous = hole.tee;
  let uncertain = false;
  for (let i = 0; i < Math.min(regulation, shots.length); i++) {
    const stroke = i + 1;
    const p = toGround(hole, shotEnd(shots[i]!), yards);
    const onGreen = inside(p, hole.boundary);
    const close =
      hole.boundary.length < 3 || nearestEdge(p, [hole.boundary]).distance <= edgeMargin;
    if (i === 0 && par > 3 && !onGreen && !close)
      results.push({ field: 'fairway', stroke, result: drive(hole, p) });
    if (onGreen && !close) {
      results.push({ field: 'gir', stroke, result: 'Hit' });
      break;
    }
    uncertain ||= close;
    if (stroke === regulation || (uncertain && stroke === shots.length)) {
      const result = uncertain ? 'Unclear' : miss(hole.pin, p, heading(previous, hole.pin));
      results.push({ field: 'gir', stroke, result });
    }
    previous = p;
  }
  return results;
}

// Manual and automatic entries share eligibility checks.
export function canConfirmEstimate(
  score: Score,
  item: ShotEstimate,
): item is ShotEstimate & { result: Exclude<Result, 'Unclear'> } {
  const { field, result } = item;
  return (
    score[field] === undefined &&
    result !== 'Unclear' &&
    !(field === 'gir' && result === 'Hit' && score.penalties)
  );
}

export function confirmEstimate(score: Score, item: ShotEstimate) {
  if (!canConfirmEstimate(score, item)) return score;
  const { field, result } = item;
  return result === 'Hit'
    ? setOutcome(score, field, true)
    : setOutcome(score, field, false, result);
}
