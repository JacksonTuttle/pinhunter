import { goodmanRoutes } from './goodmanRoutes.ts';
import { goodmanElevation } from './goodmanElevation.ts';
import { taraRoutes } from './taraRoutes.ts';
import { taraElevation } from './taraElevation.ts';
import indianMap from '../../../assets/course/indian-creek.json' with { type: 'json' };
import tiburonMap from '../../../assets/course/tiburon.json' with { type: 'json' };
import stoneMap from '../../../assets/course/stone-creek.json' with { type: 'json' };
import runMap from '../../../assets/course/eagle-run.json' with { type: 'json' };
import { courses, nines, createRouteLookup, type Card } from '../play/yardages.ts';
import { outlines } from '../courses/outlines.ts';
import { decodeHeights, routeLines, type MapPack } from './mapPack.ts';
import { courseRelief } from './courseRelief.ts';
import { playingSurface } from './turf.ts';
import willowMap from '../../../assets/course/willow-lakes.json' with { type: 'json' };
import bensonMap from '../../../assets/course/benson-park.json' with { type: 'json' };
import bayMap from '../../../assets/course/bay-hills.json' with { type: 'json' };
import riverMap from '../../../assets/course/river-wilds.json' with { type: 'json' };
import quarryMap from '../../../assets/course/quarry-oaks.json' with { type: 'json' };
import ashlandMap from '../../../assets/course/ashland.json' with { type: 'json' };
import { elevation } from './elevation.ts';
import { routes } from './routes.ts';
import type { Point } from '../play/geometry.ts';

// Local metres, east = +x, south = +z. The imagery and DEM share WGS84 bounds.
export interface Ground {
  x: number;
  z: number;
}
// Raise only the terrain in the 3D scene. Elevations and playing distances use
// unscaled heightAt, and objects such as trees and bunker lips keep their size.
export const terrainScale = 1.5;
const eagleBounds = {
  west: -96.0085,
  north: 41.1645,
  longitude: 0.024,
  latitude: 0.0165,
  width: 2014,
  depth: 1833,
};
export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const separation = (a: Ground, b: Ground) => Math.hypot(b.x - a.x, b.z - a.z);
export const heading = (a: Ground, b: Ground) => Math.atan2(b.x - a.x, a.z - b.z);
export const interpolate = (a: Ground, b: Ground, t: number) => ({
  x: mix(a.x, b.x, t),
  z: mix(a.z, b.z, t),
});

export interface Scenery {
  base: number;
  buildings: [number, number[], number[]][];
  crowns: string[];
  water: { vertices: string[]; indices: string[] };
}

function surface(id: number, area: typeof eagleBounds, rows: string[]) {
  return courseSurface(id, area, () =>
    Float32Array.from(rows.flatMap((row) => row.match(/.../g)!.map((v) => parseInt(v, 16) / 10))),
  );
}

export function groundSurface(
  id: number,
  area: typeof eagleBounds,
  samples: Float32Array,
  scenery?: Scenery | (Scenery & { photo: number; naip?: boolean }),
) {
  const gridSize = Math.sqrt(samples.length);
  if (!Number.isInteger(gridSize) || gridSize < 2) throw new Error('Invalid terrain grid');
  const edge = gridSize - 1;
  // Raster samples are pixel centers. Resample once to the vertices used by the GPU.
  const vertices = Float32Array.from(samples, (_, k) => {
    const u = clamp(((k % gridSize) * gridSize) / edge - 0.5, 0, edge),
      v = clamp((Math.floor(k / gridSize) * gridSize) / edge - 0.5, 0, edge);
    const i = Math.min(Math.floor(u), edge - 1),
      j = Math.min(Math.floor(v), edge - 1),
      n = j * gridSize + i;
    return mix(
      mix(samples[n]!, samples[n + 1]!, u - i),
      mix(samples[n + gridSize]!, samples[n + gridSize + 1]!, u - i),
      v - j,
    );
  });
  // Same diagonal and planes as mesh.quad. Markers and ray picks share the drawn surface.
  function heightAt({ x, z }: Ground) {
    const u = clamp((x * edge) / area.width, 0, edge),
      v = clamp((z * edge) / area.depth, 0, edge);
    const i = Math.min(Math.floor(u), edge - 1),
      j = Math.min(Math.floor(v), edge - 1),
      n = j * gridSize + i;
    const a = vertices[n]!,
      b = vertices[n + 1]!,
      c = vertices[n + gridSize]!,
      d = vertices[n + gridSize + 1]!;
    const f = u - i,
      g = v - j;
    return f + g <= 1 ? a + f * (b - a) + g * (c - a) : d + (1 - f) * (c - d) + (1 - g) * (b - d);
  }
  const preview = scenery && 'photo' in scenery ? scenery : undefined;
  const displayHeightAt = (p: Ground) => heightAt(p) * terrainScale;
  const grass = playingSurface(id, area, edge, displayHeightAt);
  const detail = courseRelief(id, area, edge);
  return {
    id,
    area,
    gridSize,
    heightAt,
    displayHeightAt,
    scenery,
    preview,
    ...grass,
    detail,
    surfaceAt: detail
      ? (point: Ground) => grass.surfaceAt(point) + detail.offset(point) * terrainScale
      : grass.surfaceAt,
  };
}
// Scouting, routing and scorecards only need bounds and stable course identity.
// Decode elevation, grass and relief once, when a view needs that course's terrain.
export type Land = ReturnType<typeof groundSurface>;
export function courseSurface(
  id: number,
  area: Land['area'],
  read: () => Float32Array,
  scenery?: Scenery,
): Land {
  let built: Land | undefined;
  const load = () => (built ??= groundSurface(id, area, read(), scenery));
  return {
    id,
    area,
    scenery,
    preview: undefined,
    get gridSize() {
      return load().gridSize;
    },
    get heightAt() {
      return load().heightAt;
    },
    get displayHeightAt() {
      return load().displayHeightAt;
    },
    get surfaceAt() {
      return load().surfaceAt;
    },
    get detail() {
      return load().detail;
    },
    get turf() {
      return load().turf;
    },
    get cells() {
      return load().cells;
    },
    get steps() {
      return load().steps;
    },
    get paths() {
      return load().paths;
    },
    get bunkerEdge() {
      return load().bunkerEdge;
    },
  };
}

export const eagle = surface(courses['eagle-hills-2026'].id, eagleBounds, elevation);
export const { area, gridSize, heightAt } = eagle;

export function imageryCredit(land: Land) {
  const usgs = land.preview && !land.preview.naip;
  return usgs ? 'USGS imagery' : 'USDA NAIP';
}
export const goodman = surface(
  courses['johnny-goodman-2026'].id,
  { west: -96.078, north: 41.205, longitude: 0.023, latitude: 0.017, width: 1929.3, depth: 1888.0 },
  goodmanElevation,
);
export const tara = surface(
  courses['tara-hills-2026'].id,
  { west: -96.066, north: 41.184, longitude: 0.026, latitude: 0.018, width: 2182, depth: 1999 },
  taraElevation,
);
export function localPoint(land: Land, longitude: number, latitude: number): Ground {
  const { area } = land;
  return {
    x: ((longitude - area.west) / area.longitude) * area.width,
    z: ((area.north - latitude) / area.latitude) * area.depth,
  };
}
export function mappedRoutes(
  land: Land,
  lines: { way: number; green?: number; points: number[][]; boundary: number[][] }[],
) {
  const local = ([lon, lat]: number[]) => localPoint(land, lon!, lat!);
  return lines.map(({ points, way, green, boundary }) => {
    const path = points.map(local);
    const tee = path[0]!,
      pin = path.at(-1)!;
    const chain = [0];
    for (let i = 1; i < path.length; i++)
      chain.push(chain[i - 1]! + separation(path[i - 1]!, path[i]!));
    const length = chain.at(-1)!;
    return {
      land,
      green,
      boundary: boundary.map(local),
      tee,
      pin,
      path,
      way,
      length,
      chain,
      bearing: heading(tee, pin),
    };
  });
}
export const holes = mappedRoutes(eagle, routes);

// JSON imports infer a mixed array for each roof. Check the tuple before meshing it.
type CoursePack = Omit<MapPack, 'buildings'> & { buildings: (number | number[])[][] };
function publishedMap(version: Card['version'], pack: CoursePack) {
  const { area, heights, greens, buildings, ...scenery } = pack;
  if (
    !buildings.every(
      (roof): roof is Scenery['buildings'][number] =>
        roof.length === 3 &&
        typeof roof[0] === 'number' &&
        Array.isArray(roof[1]) &&
        Array.isArray(roof[2]),
    )
  )
    throw new Error('Invalid building data: ' + version);
  const land = courseSurface(courses[version].id, area, () => decodeHeights(heights), {
    ...scenery,
    buildings,
  });
  const lines = routeLines(outlines[courses[version].id] ?? [], greens);
  if (
    lines.length !== Math.max(18, nines({ version }).length * 9) ||
    lines.some((line) => !line.green || line.boundary.length < 3)
  )
    throw new Error('Incomplete course map: ' + version);
  return { land, holes: mappedRoutes(land, lines) };
}

export const { land: willow, holes: willowHoles } = publishedMap('willow-lakes-2026', willowMap);
export const { land: benson, holes: bensonHoles } = publishedMap('benson-park-2026', bensonMap);
export const { land: bay, holes: bayHoles } = publishedMap('bay-hills-2026', bayMap);
export const { land: ashland, holes: ashlandHoles } = publishedMap('ashland-2026', ashlandMap);
export const { land: river, holes: riverHoles } = publishedMap('river-wilds-2026', riverMap);
export const { land: quarry, holes: quarryHoles } = publishedMap('quarry-oaks-2026', quarryMap);
export const { land: stone, holes: stoneHoles } = publishedMap('stone-creek-2026', stoneMap);
export const { land: run, holes: runHoles } = publishedMap('eagle-run-2026', runMap);
export const { land: indian, holes: indianHoles } = publishedMap('indian-creek-2026', indianMap);
export const { land: tiburon, holes: tiburonHoles } = publishedMap('tiburon-2026', tiburonMap);
const layouts = {
  'indian-creek-2026': indianHoles,
  'tiburon-2026': tiburonHoles,
  'stone-creek-2026': stoneHoles,
  'eagle-run-2026': runHoles,
  'river-wilds-2026': riverHoles,
  'quarry-oaks-2026': quarryHoles,
  'eagle-hills-2026': holes,
  'tara-hills-2026': mappedRoutes(tara, taraRoutes),
  'johnny-goodman-2026': mappedRoutes(goodman, goodmanRoutes),
  'willow-lakes-2026': willowHoles,
  'benson-park-2026': bensonHoles,
  'bay-hills-2026': bayHoles,
  'ashland-2026': ashlandHoles,
} satisfies Record<Card['version'], typeof holes>;
export const siteHoles = (card: Card) => layouts[card.version];
const routeMap = createRouteLookup<MappedHole>();

export function mapHoles(card?: Card) {
  return card ? routeMap(card, siteHoles(card)) : holes;
}
export type MappedHole = (typeof holes)[number] & { mappedCenter?: Ground };

export function along(h: MappedHole, fraction: number): Ground {
  const d = clamp(fraction, 0, 1) * h.length;
  const i = Math.max(
    1,
    h.chain.findIndex((v) => v >= d),
  );
  return interpolate(
    h.path[i - 1]!,
    h.path[i]!,
    (d - h.chain[i - 1]!) / (h.chain[i]! - h.chain[i - 1]!),
  );
}

// Map simulated shots by progress along the route. Offset across a fixed axis
// so even a sharp dogleg has continuous and reversible target coordinates.
export function toGround(h: MappedHole, p: Point, yards: number): Ground {
  const center = along(h, p.y / yards);
  const past = Math.max(0, p.y - yards) * 0.9144;
  return {
    x: center.x + Math.cos(h.bearing) * p.x * 0.9144 + Math.sin(h.bearing) * past,
    z: center.z + Math.sin(h.bearing) * p.x * 0.9144 - Math.cos(h.bearing) * past,
  };
}
export function toDemo(h: MappedHole, point: Ground, yards: number, beyond = 0): Point {
  const cos = Math.cos(h.bearing),
    sin = Math.sin(h.bearing);
  const depth = (p: Ground) => (p.x - h.tee.x) * sin - (p.z - h.tee.z) * cos;
  const original = h.mappedCenter ?? h.pin;
  const past = depth(point) - depth(original);
  if (beyond && past > 0) {
    return {
      x: clamp(((point.x - original.x) * cos + (point.z - original.z) * sin) / 0.9144, -60, 60),
      y: yards + Math.min(beyond, past / 0.9144),
    };
  }
  const d = clamp(depth(point), 0, depth(original));
  const i = Math.max(
    1,
    h.path.findIndex((p) => depth(p) >= d),
  );
  const a = h.path[i - 1]!,
    b = h.path[i]!;
  const f = (d - depth(a)) / (depth(b) - depth(a));
  const center = interpolate(a, b, f);
  return {
    x: clamp(((point.x - center.x) * cos + (point.z - center.z) * sin) / 0.9144, -60, 60),
    y: clamp(mix(h.chain[i - 1]!, h.chain[i]!, f) / h.length, 0, 1) * yards,
  };
}

export function earthUrl(h: MappedHole) {
  const { area, heightAt } = h.land;
  const p = along(h, 0.5);
  const lat = area.north - (p.z / area.depth) * area.latitude;
  const lon = area.west + (p.x / area.width) * area.longitude;
  const bearing = ((h.bearing * 180) / Math.PI + 360) % 360;
  const base = h.land.scenery?.base ?? 290;
  return `https://earth.google.com/web/@${lat.toFixed(7)},${lon.toFixed(7)},${(base + heightAt(p)).toFixed(1)}a,${Math.round(h.length * 1.25)}d,35y,${bearing.toFixed(1)}h,45t,0r`;
}
