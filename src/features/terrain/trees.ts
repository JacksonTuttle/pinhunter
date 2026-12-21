// One fork with three tapered limbs. Each limb terminates inside a separate
// crown with a lower and upper ring. All pieces share the mapped root.
const sides = 5;
const limbs = 3;
export const treeVertices = 6 + limbs * (1 + 2 + sides * 2);
export const treeTriangles = 6 + limbs * (3 + sides * 4);

type Vertex = (
  x: number,
  y: number,
  z: number,
  tag: number,
  rootX: number,
  rootZ: number,
) => number;
type Triangle = (a: number, b: number, c: number) => void;

// Pack a local unit normal into the fraction of tag 5. This leaves the two
// root coordinates available to hide an entire tree in a single vertex pass.
function leafTag(x: number, y: number, z: number) {
  const a = Math.round((x + 1) * 15.5);
  const b = Math.round((y + 1) * 15.5);
  const c = Math.round((z + 1) * 15.5);
  return 5 + (a * 1024 + b * 32 + c + 0.5) / 32768;
}

export function tree(
  vertex: Vertex,
  triangle: Triangle,
  x: number,
  y: number,
  z: number,
  h: number,
) {
  // The shape follows the tree's location, independent of mesh order.
  const phase = x * 1.73 + z * 0.59;
  const spread = Math.sin(phase * 0.71);
  const radius = Math.min(6.3, h * 0.47) * (1 + 0.22 * spread);
  const trunk = Math.max(0.12, Math.min(0.46, h * 0.026));
  const fork = y + h * (0.18 + 0.043 * Math.cos(phase));
  const lean = radius * 0.09;
  let base = 0;
  for (let i = 0; i < 3; i++) {
    const angle = phase + (i * 2 * Math.PI) / 3;
    const dx = trunk * Math.sin(angle),
      dz = trunk * Math.cos(angle);
    const tag = 6.24 - 0.15 * Math.sin(angle + 0.58);
    const v = vertex(x + dx, y - 0.5, z + dz, tag, x, z);
    if (!i) base = v;
    vertex(
      x + 0.76 * dx + lean * Math.sin(phase),
      fork,
      z + 0.76 * dz + lean * Math.cos(phase),
      tag,
      x,
      z,
    );
    const next = i === 2 ? base : v + 2;
    triangle(v, next, v + 1);
    triangle(v + 1, next, next + 1);
  }
  for (let arm = 0; arm < limbs; arm++) {
    const angle = phase + arm * 2.54;
    const lateral = arm === 0 ? 0.14 : 0.54;
    const cx = x + lateral * radius * Math.sin(angle);
    const cz = z + lateral * radius * Math.cos(angle);
    const high = arm === 0 ? 1 : 0.75 + 0.104 * Math.sin(angle * 1.82);
    const low = arm === 0 ? 0.38 : 0.31 + 0.057 * Math.cos(angle);
    const wide = radius * (arm === 0 ? 0.78 : 0.64);
    const tip = vertex(cx, y + h * (high + low) * 0.5, cz, 6.21, x, z);
    for (let j = 0; j < 3; j++) triangle(base + 1 + 2 * j, base + 1 + 2 * ((j + 1) % 3), tip);
    const bottom = vertex(cx, y + low * h, cz, leafTag(0, -1, 0), x, z);
    const top = vertex(cx, y + high * h, cz, leafTag(0, 1, 0), x, z);
    for (let ring = 0; ring < 2; ring++) {
      const up = ring === 0 ? -0.44 : 0.43;
      const horizontal = Math.sqrt(1 - up * up);
      for (let j = 0; j < sides; j++) {
        const a = angle + ((j + 0.48 * ring) * 2 * Math.PI) / sides;
        const dx = Math.sin(a),
          dz = Math.cos(a);
        const r = wide * (0.98 + 0.15 * Math.cos(phase + 4.2 * j + 2.8 * arm + ring));
        const rise = 0.31 + 0.37 * ring + 0.094 * Math.sin(a * 3.2);
        const v = vertex(
          cx + r * dx,
          y + h * (low + (high - low) * rise),
          cz + r * dz,
          leafTag(dx * horizontal, up, dz * horizontal),
          x,
          z,
        );
        const next = j === sides - 1 ? v - sides + 1 : v + 1;
        if (ring === 0) triangle(bottom, v, next);
        else {
          triangle(v - sides, next - sides, v);
          triangle(next - sides, v, next);
          triangle(top, next, v);
        }
      }
    }
  }
  return radius;
}
