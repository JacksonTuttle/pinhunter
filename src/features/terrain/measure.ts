import { interpolate, type Ground, type MappedHole } from './land.ts';
import { hasCarry, type Club } from '../play/bag.ts';

// Local WGS84 east/north scale compensates for rounded map dimensions.
export function mapYards(a: Ground, b: Ground, hole: Pick<MappedHole, 'land'>) {
  const { area } = hole.land;
  const rad = Math.PI / 180;
  const latitude = (area.north - ((a.z + b.z) * 0.5 * area.latitude) / area.depth) * rad;
  const e2 = 0.00669437999014;
  const w = Math.sqrt(1 - e2 * Math.sin(latitude) ** 2);
  const east =
    (((a.x - b.x) / area.width) * area.longitude * rad * Math.cos(latitude) * 6378137) / w;
  const north = (((a.z - b.z) / area.depth) * area.latitude * rad * 6378137 * (1 - e2)) / w ** 3;
  return Math.hypot(east, north) / 0.9144;
}

export function onMap(hole: MappedHole, point: Ground) {
  const { width, depth } = hole.land.area;
  return point.x >= 0 && point.x <= width && point.z >= 0 && point.z <= depth;
}

// Walk back from the green to the first crossing of the requested radius.
// Route length around a bend can differ substantially from the direct approach.
export function layupPoint(hole: MappedHole, from: Ground, leave: number): Ground | null {
  const direct = mapYards(from, hole.pin, hole);
  if (!(leave > 0 && leave < direct)) return null;
  for (let i = hole.path.length - 2; i >= 0; i--) {
    let outside = hole.path[i]!;
    if (mapYards(outside, hole.pin, hole) < leave) continue;
    let inside = hole.path[i + 1]!;
    for (let j = 0; j < 18; j++) {
      const mid = interpolate(inside, outside, 0.5);
      if (mapYards(mid, hole.pin, hole) > leave) outside = mid;
      else inside = mid;
    }
    // A player beside or beyond the green may be playing from another direction.
    const forward =
      (inside.x - from.x) * (hole.pin.x - from.x) + (inside.z - from.z) * (hole.pin.z - from.z);
    return forward > 0 && mapYards(from, inside, hole) < direct ? inside : null;
  }
  return null;
}

export function initialMark(hole: MappedHole, from: Ground) {
  const direct = mapYards(from, hole.pin, hole);
  return layupPoint(hole, from, Math.min(100, direct / 2)) ?? interpolate(from, hole.pin, 0.5);
}

export const leaveOptions = [75, 100, 125, 150] as const;

export function measureShot(hole: MappedHole, from: Ground, mark: Ground, bag: readonly Club[]) {
  const toTarget = Math.round(mapYards(from, mark, hole));
  const remaining = Math.round(mapYards(mark, hole.pin, hole));
  // Compare saved carries, with shorter clubs first on ties. No roll or shot prediction.
  let closest: (Club & { yards: number }) | undefined;
  for (const club of bag) {
    if (!hasCarry(club)) continue;
    if (
      !closest ||
      Math.abs(club.yards - toTarget) < Math.abs(closest.yards - toTarget) ||
      (Math.abs(club.yards - toTarget) === Math.abs(closest.yards - toTarget) &&
        club.yards < closest.yards)
    )
      closest = club;
  }
  return { toTarget, remaining, closest };
}
