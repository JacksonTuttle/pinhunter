import { groundSurface, mappedRoutes } from '../terrain/land.ts';
import { decodeHeights, routeLines, type MapPack } from '../terrain/mapPack.ts';
import type { Site } from './catalog.ts';

export type PreviewPack = MapPack;

export function previewLand(site: Site, pack: PreviewPack, photo: number) {
  const { area, heights, greens, ...scenery } = pack;
  const land = groundSurface(site.id, area, decodeHeights(heights), { photo, ...scenery });
  return { land, holes: mappedRoutes(land, routeLines(site.holes ?? [], greens)) };
}
