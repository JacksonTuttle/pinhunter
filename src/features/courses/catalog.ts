import { outlines } from './outlines.ts';
import { cards, courses, type Card } from '../play/yardages.ts';
import { nebraska } from './nebraska.ts';

export interface Coordinates {
  latitude: number;
  longitude: number;
}
export interface Site extends Coordinates {
  id: number;
  name: string;
  city?: string;
  card?: Card;
  holes?: number[][];
}

const playable = new Map<number, Card>(cards.map((card) => [courses[card.version].id, card]));
export const catalog: Site[] = nebraska.map(([id, name, latitude, longitude, city]) => {
  const card = playable.get(id);
  return {
    id,
    name,
    latitude,
    longitude,
    city: city ?? (card ? courses[card.version].location.split(',')[0] : undefined),
    card,
    holes: outlines[id],
  };
});
const rad = Math.PI / 180;
export function milesBetween(a: Coordinates, b: Coordinates) {
  const lat = (b.latitude - a.latitude) * rad,
    lon = (b.longitude - a.longitude) * rad;
  const h =
    Math.sin(lat / 2) ** 2 +
    Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(lon / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}
export function findCourses(query: string, origin?: Coordinates) {
  const search = query.trim().toLowerCase();
  const words = search.split(/\s+/);
  return catalog
    .filter((site) => {
      // Only an explicit search can surface a course without a playable card.
      if (!search) return !!site.card;
      const text = (site.name + ' ' + (site.city ?? '')).toLowerCase();
      return words.every((word) => text.includes(word));
    })
    .map((site) => ({ site, miles: origin ? milesBetween(origin, site) : undefined }))
    .sort(
      (a, b) =>
        Number(!!b.site.card) - Number(!!a.site.card) ||
        (a.miles ?? 0) - (b.miles ?? 0) ||
        a.site.name.localeCompare(b.site.name),
    );
}
// Home follows the same playable-only list as Near me with no search text.
export function nearestCourse(origin: Coordinates) {
  const first = findCourses('', origin)[0];
  if (!first?.site.card || first.miles === undefined || !Number.isFinite(first.miles)) return null;
  return { site: first.site, miles: first.miles };
}
// Requests use the public course center only, never the golfer's coordinates.
export function previewUrl(site: Site, zoom: boolean, latitudeSpan?: number) {
  const { latitude, longitude } = site;
  const y = zoom ? (latitudeSpan ? latitudeSpan / 4 : 0.005) : 0.011,
    x = y / Math.cos(latitude * rad);
  const box = [longitude - x, latitude - y, longitude + x, latitude + y]
    .map((v) => v.toFixed(6))
    .join(',');
  return `https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/export?bbox=${box}&bboxSR=4326&imageSR=3857&size=900,900&format=jpg&f=image`;
}
