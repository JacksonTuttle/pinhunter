import { clamp, separation, type Ground } from './land.ts';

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
