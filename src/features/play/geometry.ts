// Demo world units are yards right of the centerline (x) and forward from the tee (y).
export interface Point {
  x: number;
  y: number;
}
export const tee: Point = { x: 0, y: 0 };
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export function clubTarget(ball: Point, pin: Point, carry: number): Point {
  const t = Math.min(1, carry / (distance(ball, pin) || 1));
  return { x: ball.x + (pin.x - ball.x) * t, y: ball.y + (pin.y - ball.y) * t };
}
