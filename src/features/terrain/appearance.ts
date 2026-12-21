import type { Point } from '../play/geometry.ts';

export const polos = [
  { name: 'Champagne', color: '#E9D3A5', shade: '#BA9662' },
  { name: 'Ocean', color: '#6AC1FF', shade: '#2773AC' },
  { name: 'Jade', color: '#55DEAE', shade: '#168263' },
  { name: 'Coral', color: '#FF917C', shade: '#B33B38' },
  { name: 'Pearl', color: '#F5F4EB', shade: '#A2B6C5' },
] as const;
export const tones = ['#FFD9AD', '#E8AD76', '#C3875E', '#985835', '#6B3F2C', '#492E22'];
export interface Appearance {
  polo: number;
  tone: number;
}
export const defaultLook: Appearance = { polo: 0, tone: 1 };

export function clubShape(name = '') {
  const club = name.toLowerCase();
  if (club === 'putter') return 'putter';
  if (club === 'driver' || club.endsWith('-wood') || club.endsWith('-hybrid')) return 'wood';
  return 'iron';
}

export interface GolferAnchor {
  ball: Point;
  size: number;
  width: number;
  pin?: Point;
  target?: Point;
}

export type CourseMarker = Omit<GolferAnchor, 'size'> & { height: number; flat: boolean };

// Keep the player legible at phone scale without covering short shots.
// Use the framed hole height, independent of how far the panel is open.
export function golferSize({ width, height, flat, ball, pin, target }: CourseMarker) {
  const span = (p?: Point) => (p ? Math.hypot(p.x - ball.x, p.y - ball.y) : Infinity);
  const room = Math.min(span(pin), span(target));
  return Math.round(
    Math.max(30, Math.min(flat ? 44 : 54, width * 0.135, height * 0.14, 26 + room * 0.5)),
  );
}

// The clubhead rests on the right edge at y=184 in the 160 × 200 viewBox.
// Move only the artwork, never the projected ball or the target's hit area.
export function golferPlacement({ ball, size, width, pin, target }: GolferAnchor) {
  const gap = 6;
  const reach = size * 0.8 + gap;
  const top = ball.y - size * 0.92;
  const left = ball.x - reach;
  function blocks(point: Point | undefined, above: number) {
    return (
      point &&
      point.x >= left - 12 &&
      point.x < ball.x - 12 &&
      point.y >= top - 6 &&
      point.y <= ball.y + above
    );
  }
  const flip = left < 0 || (ball.x + reach <= width && !!(blocks(pin, 32) || blocks(target, 16)));
  return { left: flip ? ball.x + gap : left, top, flip };
}

export function validLook(value: Appearance) {
  return (
    !!value &&
    Number.isInteger(value.polo) &&
    !!polos[value.polo] &&
    Number.isInteger(value.tone) &&
    !!tones[value.tone]
  );
}
