// Demo world units are yards right of the centerline (x) and forward from the tee (y).
export interface Point {
  x: number;
  y: number;
}
export const tee: Point = { x: 0, y: 0 };
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

// A web Pressable sends a click with offsets, while native presses use locations.
export function localTap(event: {
  locationX?: number;
  locationY?: number;
  offsetX?: number;
  offsetY?: number;
}): Point | null {
  const x = event.locationX ?? event.offsetX;
  const y = event.locationY ?? event.offsetY;
  return x !== undefined && y !== undefined && Number.isFinite(x) && Number.isFinite(y)
    ? { x, y }
    : null;
}

// Screen points only. The flag and ring can share touch space at low zoom.
// Keep the pole and pennant tappable without swallowing a nearby landing point.
export function prefersFlag(tap: Point, flag: Point, aim: Point) {
  const x = tap.x - flag.x;
  const y = tap.y - flag.y;
  if (x < -20 || x > 34 || y < -39 || y > 13) return false;
  const pole = Math.hypot(x, y - Math.max(-26, Math.min(0, y)));
  const pennant = Math.hypot(x - 9, y + 22);
  return Math.min(pole, pennant) <= distance(tap, aim);
}

export function inLandingZone(tap: Point, aim: Point, rx: number, ry: number) {
  return Math.hypot((tap.x - aim.x) / rx, (tap.y - aim.y) / ry) <= 1;
}

// Always use the same demo yard plane, even when the map or camera changes.
export function shotDistances(ball: Point, target: Point, pin: Point) {
  return {
    shot: Math.round(distance(ball, target)),
    left: Math.round(distance(target, pin)),
    direct: Math.round(distance(ball, pin)),
  };
}

export function clubTarget(ball: Point, pin: Point, carry: number | null): Point {
  if (carry === null) return pin;
  const t = Math.min(1, carry / (distance(ball, pin) || 1));
  return { x: ball.x + (pin.x - ball.x) * t, y: ball.y + (pin.y - ball.y) * t };
}
