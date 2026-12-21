// Clip the height and imagery candidates to playable scenery, then pack both models.
import { readFileSync, writeFileSync } from 'node:fs';
import { scenery as sceneFor } from '../src/features/terrain/mesh.ts';
import { treeVertices, woodlandVertices } from '../src/features/terrain/trees.ts';
import { distanceToHole } from '../src/features/play/greenDistance.ts';
import { cards } from '../src/features/play/yardages.ts';
import { siteHoles } from '../src/features/terrain/land.ts';
import { inside } from '../src/features/terrain/polygon.ts';
import { turfTexture, pathTexture } from '../src/features/terrain/turf.ts';

const encode = (n) => n.toString(36).padStart(2, '0');

function classify(holes, candidates) {
  const land = holes[0].land;
  const scenery = sceneFor(land);
  const { width, depth } = land.area;
  const size = 2048;
  const cuts = turfTexture(land.turf, size);
  const paths = pathTexture(land, size, cuts);
  const excluded = new Uint8Array(size * size);
  for (let i = 0; i < excluded.length; i++) if (cuts[4 * i] || paths?.[i]) excluded[i] = 1;
  function omit(ring) {
    const xs = ring.map((p) => (p.x * size) / width),
      zs = ring.map((p) => (p.z * size) / depth);
    for (
      let j = Math.max(0, Math.floor(Math.min(...zs)));
      j <= Math.min(size - 1, Math.max(...zs));
      j++
    )
      for (
        let i = Math.max(0, Math.floor(Math.min(...xs)));
        i <= Math.min(size - 1, Math.max(...xs));
        i++
      )
        if (inside({ x: ((i + 0.5) * width) / size, z: ((j + 0.5) * depth) / size }, ring))
          excluded[j * size + i] = 1;
  }
  for (const hole of holes) omit(hole.boundary);
  for (const [, roof] of scenery.buildings)
    omit(
      Array.from({ length: roof.length / 2 }, (_, i) => ({ x: roof[2 * i], z: roof[2 * i + 1] })),
    );
  const vertices =
    scenery.water.vertices
      .join('')
      .match(/.{7}/g)
      ?.map((v) => ({
        x: parseInt(v.slice(0, 3), 36) / 10,
        z: parseInt(v.slice(3, 6), 36) / 10,
      })) ?? [];
  for (const face of scenery.water.indices.join('').match(/.{9}/g) ?? [])
    omit(face.match(/.{3}/g).map((v) => vertices[parseInt(v, 36)]));

  function clearance(x, z) {
    const padding = 2;
    const i = Math.floor((x * size) / width),
      j = Math.floor((z * size) / depth);
    if (i < padding || j < padding || i + padding >= size || j + padding >= size) return;
    for (let y = j - padding; y <= j + padding; y++)
      for (let u = i - padding; u <= i + padding; u++) if (excluded[y * size + u]) return;
    if (land.bunkerEdge({ x, z }) >= -1) return;
    let d = Infinity;
    for (const hole of holes) d = Math.min(d, distanceToHole({ x, z }, hole));
    if (d >= 11 && d < 215) return d;
  }
  // One set of observed peaks for both models. Check spacing again at the
  // exact positions the renderer will use, including across the layer split.
  const roots = [];
  const cells = new Map();
  for (const [u, v, h] of candidates) {
    const x = (u * width) / 1295,
      z = (v * depth) / 1295;
    const d = clearance(x, z);
    if (d === undefined) continue;
    const cell = Math.floor(x / 6) + 1000 * Math.floor(z / 6);
    let near = false;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const neighbors = cells.get(cell + i + j * 1000);
        if (neighbors?.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 36)) near = true;
      }
    if (near) continue;
    const root = { x, z, d, code: encode(u) + encode(v) + h.toString(36) };
    roots.push(root);
    if (!cells.has(cell)) cells.set(cell, []);
    cells.get(cell).push(root);
  }
  // Spend the available geometry on the closest trees first. Never add
  // extra stand models just to make the forest appear fuller.
  roots.sort((a, b) => a.d - b.d);
  const limit = Math.min(
    2400,
    Math.floor((250000 - roots.length * woodlandVertices) / (treeVertices - woodlandVertices)),
  );
  if (limit < 1 || roots.length - limit > 10000) throw Error('Tree mesh exceeds budget');
  const codes = roots.map((p) => p.code);
  return { crowns: codes.slice(0, limit).join(''), forest: codes.slice(limit).join('') };
}

const output = {};
const sites = process.argv.includes('--sites');
const peaks = sites ? undefined : JSON.parse(readFileSync('.expo/trees/candidates.json', 'utf8'));
for (const card of cards) {
  const holes = siteHoles(card);
  const { id, area } = holes[0].land;
  const stem = card.version.replace(/-\d{4}$/, '');
  if (sites) {
    output[stem] = { id, ...area };
    continue;
  }
  const packed = classify(holes, peaks[id]);
  output[id] = packed;
  console.log(stem, packed.crowns.length / 5, packed.forest.length / 5);
}
if (sites) console.log(JSON.stringify(output));
else writeFileSync('assets/course/woodland.json', JSON.stringify(output) + '\n');
