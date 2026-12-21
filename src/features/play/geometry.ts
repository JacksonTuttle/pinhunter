// Demo world units are yards right of the centerline (x) and forward from the tee (y).
export interface Point {
  x: number;
  y: number;
}
export const tee: Point = { x: 0, y: 0 };
export const maxBeyondCenter = 40;
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export const panelLayout = { grip: 44, club: 64, overlap: 4, bottom: 14 };

// Fit the shot above the tee table, but draw down to the collapsed grip.
// Play and Scout share this projection. Neither dimension depends on the
// score panel, Scout's distance bar or its expanded layup controls.
export function roundViewport(screenHeight: number, bottom: number, fontScale: number) {
  const { grip, club, overlap } = panelLayout;
  const base = screenHeight - Math.max(bottom, panelLayout.bottom) - grip + overlap;
  const adjustments = 44,
    actions = 46,
    tees = 68;
  const textScale = Math.min(1.4, Math.max(1, fontScale));
  const reserve = club + actions + (adjustments + tees) * textScale;
  const canvasHeight = Math.max(1, base);
  return { canvasHeight, fitHeight: Math.max(canvasHeight * 0.5, canvasHeight - reserve) };
}

export type RoundViewport = ReturnType<typeof roundViewport>;

export type Direction = 'left' | 'right' | 'forward' | 'back';

export function adjustmentDirection(action: string): Direction | undefined {
  if (action === 'increment') return 'forward';
  if (action === 'decrement') return 'back';
  if (action === 'left' || action === 'right') return action;
}

// Same demo bounds as toDemo. A turn of the camera never changes the shot axis.
export function stepAim(target: Point, yards: number, direction: Direction): Point {
  const x = target.x + (direction === 'left' ? -5 : direction === 'right' ? 5 : 0);
  const y = target.y + (direction === 'forward' ? 5 : direction === 'back' ? -5 : 0);
  return { x: Math.max(-60, Math.min(60, x)), y: Math.max(0, Math.min(yards, y)) };
}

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

// The ruler's 64-point handle can cover the green. Give a stationary
// tap to the nearer marker, including the full pole and pennant in Scout.
export function rulerTap(tap: Point, target: Point, pin: Point | null, shape: 'center' | 'flag') {
  const gap = distance(tap, target);
  if (pin) {
    // Always honor the visible dot, even when the two centers differ by a fraction of a point.
    if (distance(tap, pin) <= 6) return 'inspect';
    const inspect =
      shape === 'flag'
        ? prefersFlag(tap, pin, target)
        : Math.abs(tap.x - pin.x) <= 24 &&
          Math.abs(tap.y - pin.y) <= 24 &&
          distance(tap, pin) <= gap;
    if (inspect) return 'inspect';
  }
  return gap > 16 ? 'place' : 'hold';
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

// An approach is due on shot 1, 2 or 3 for par 3, 4 or 5. Use recorded
// landings, never the editable stroke total (which starts at par).
export function defaultTarget(
  ball: Point,
  pin: Point,
  carry: number | null,
  par: number,
  completed: number,
) {
  if (completed >= par - 3) return pin;
  const direct = distance(ball, pin);
  // Use the ruler's layup when a club would reach the flag early, there
  // is no carry yet, or this is the second shot of a three-shot hole.
  const layup = direct - defaultLeave(direct);
  const planned =
    carry === null || carry >= direct ? layup : completed > 0 ? Math.min(carry, layup) : carry;
  return clubTarget(ball, pin, planned);
}

export function defaultLeave(direct: number) {
  return Math.min(100, direct / 2);
}

export function clubTarget(ball: Point, pin: Point, carry: number | null): Point {
  if (carry === null) return pin;
  const t = Math.min(1, carry / (distance(ball, pin) || 1));
  return { x: ball.x + (pin.x - ball.x) * t, y: ball.y + (pin.y - ball.y) * t };
}
