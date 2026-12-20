import { groundSurface, mappedRoutes, type Land, type PreviewScenery } from '../terrain/land.ts';
import type { Site } from './catalog.ts';

export interface PreviewPack extends Omit<PreviewScenery, 'photo'> {
  area: Land['area'];
  heights: string;
  greens: Record<number, { green: number; center: number[]; boundary: number[][] }>;
}

// Bundled USGS 3DEP pixels. Each character holds five delta bits plus a continuation bit.
const alphabet = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
function decodeHeights(data: string) {
  const grid = new Float32Array(161 * 161);
  let height = 0,
    index = 0,
    delta = 0,
    bits = 0;
  for (const letter of data) {
    const digit = alphabet.indexOf(letter);
    if (digit < 0 || bits > 15) throw new Error('Invalid terrain sample');
    delta |= (digit & 31) << bits;
    if (digit >= 32) {
      bits += 5;
      continue;
    }
    height += (delta >>> 1) ^ -(delta & 1);
    grid[index++] = height / 10;
    bits = delta = 0;
  }
  if (bits || index !== grid.length) throw new Error('Incomplete terrain');
  return grid;
}

export function previewLand(site: Site, pack: PreviewPack, photo: number) {
  const { area, heights, greens, ...scenery } = pack;
  const land = groundSurface(area, decodeHeights(heights), { photo, ...scenery });
  const lines = (site.holes ?? []).map(([way, ...pairs]) => {
    const outline = greens[way!];
    const points = Array.from({ length: pairs.length / 2 }, (_, i) => [
      pairs[i * 2 + 1]!,
      pairs[i * 2]!,
    ]);
    if (outline) points[points.length - 1] = outline.center;
    return { way: way!, green: outline?.green, boundary: outline?.boundary ?? [], points };
  });
  return { land, holes: mappedRoutes(land, lines) };
}
