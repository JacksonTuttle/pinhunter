// Build the two tree layers together from the bundled course data.
// The three original lidar courses and preview packs bypass this generator.
import { writeFileSync } from 'node:fs';
import Jimp from 'jimp-compact';
import { distanceToHole } from '../src/features/play/greenDistance.ts';
import { cards, courses } from '../src/features/play/yardages.ts';
import { river, siteHoles } from '../src/features/terrain/land.ts';
import { inside } from '../src/features/terrain/polygon.ts';
import { turfTexture, pathTexture } from '../src/features/terrain/turf.ts';

const encode = (n) => n.toString(36).padStart(2, '0');
const noise = (seed) => {
  const x = Math.sin(seed) * 43758.5453;
  return x - Math.floor(x);
};

function classify(holes, image) {
  const land = holes[0].land;
  const { area, scenery } = land;
  const { width, depth } = area;
  const { data, width: w, height: h } = image.bitmap;
  const size = 1024;
  // Newer high-resolution NAIP frames are brighter and less saturated.
  const bright = w >= 4096;
  const candidates = scenery.crowns
    .join('')
    .match(/.{5}/g)
    .map((v) => ({
      code: v,
      x: (parseInt(v.slice(0, 2), 36) * width) / 672,
      z: (parseInt(v.slice(2, 4), 36) * depth) / 611,
    }));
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

  // Evaluate both layers after quantization. Keep individual trees closer to
  // paths than the larger stand models while keeping all roots off the cuts.
  function open(x, z, padding) {
    const i = Math.floor((x * size) / width),
      j = Math.floor((z * size) / depth);
    if (i < padding || j < padding || i + padding >= size || j + padding >= size) return false;
    for (let y = j - padding; y <= j + padding; y++)
      for (let u = i - padding; u <= i + padding; u++) if (excluded[y * size + u]) return false;
    if (land.bunkerEdge({ x, z }) >= -1) return false;
    let d = Infinity;
    for (const hole of holes) d = Math.min(d, distanceToHole({ x, z }, hole));
    return d >= 11 && d < 215;
  }
  const prior = candidates.filter(({ x, z }) => open(x, z, 1));
  const crowns = prior.map(({ code }) => code).join('');
  // River Wilds already has height-based candidates. A dark fairway or
  // shadow in the photo should never add a second stand here.
  if (land === river) return { crowns, forest: '' };

  function spaced(x, z) {
    let near = !bright;
    for (const p of prior) {
      const d2 = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d2 < 6 ** 2) return false;
      if (d2 < 32 ** 2) near = true;
    }
    return near;
  }
  // Look for a stand of foliage, not a single dark pixel, shadow or uniform short grass.
  function wooded(x, z) {
    const px = Math.round((x * w) / width),
      py = Math.round((z * h) / depth);
    const step = Math.max(1, Math.round((2.5 * w) / width));
    let texture = 0,
      dark = 0,
      sum = 0,
      sum2 = 0,
      green = 0;
    for (let j = -3; j <= 3; j++)
      for (let i = -3; i <= 3; i++) {
        const k = 4 * ((py + step * j) * w + px + step * i);
        const r = data[k],
          g = data[k + 1],
          b = data[k + 2];
        if (bright ? g > r * 0.98 && g > b * 1.02 : g > r * 1.08 && g > b * 1.12) green++;
        if (g < (bright ? 120 : 84)) dark++;
        // A single shadow edge can have high variance. Look for repeated
        // light and dark changes across the patch in both directions.
        const delta = bright ? 20 : 10;
        if (i > -3 && Math.abs(g - data[k + 1 - 4 * step]) > delta) texture++;
        if (j > -3 && Math.abs(g - data[k + 1 - 4 * w * step]) > delta) texture++;
        sum += g;
        sum2 += g * g;
      }
    if (texture < 14) return false;
    const variance = sum2 / 49 - (sum / 49) ** 2;
    return bright
      ? green >= 26 && dark >= 26 && variance > 380
      : green >= 30 && dark >= 25 && variance > 84;
  }
  // Stagger and jitter the grid. The detailed outer trees use their own model.
  const spacing = 10.5;
  const roots = [];
  for (let j = 1; j * spacing < depth - 12; j++)
    for (let i = 1; i * spacing < width - 12; i++) {
      const seed = j * 1000 + i;
      const u = Math.round(
        ((i + (j % 2) * 0.5 + 0.6 * (noise(seed) - 0.5)) * spacing * 1295) / width,
      );
      const v = Math.round(((j + 0.56 * (noise(-seed * 1.81) - 0.5)) * spacing * 1295) / depth);
      const x = (u * width) / 1295,
        z = (v * depth) / 1295;
      if (
        x < 10 ||
        z < 10 ||
        x > width - 10 ||
        z > depth - 10 ||
        !wooded(x, z) ||
        !open(x, z, 2) ||
        !spaced(x, z)
      )
        continue;
      const height = Math.round(
        12 + noise(seed * 0.79) * 7 + 1.8 * Math.sin(x * 0.062 + z * 0.035),
      );
      roots.push(encode(u) + encode(v) + height.toString(36));
    }
  return { crowns, forest: roots.join('') };
}

const output = {};
for (const card of cards) {
  const holes = siteHoles(card);
  if (!holes[0].land.scenery) continue;
  const stem = card.version.replace(/-\d{4}$/, '');
  const photo = await Jimp.read('assets/course/' + stem + '.jpg');
  const packed = classify(holes, photo);
  output[courses[card.version].id] = packed;
  console.log(stem, packed.crowns.length / 5, packed.forest.length / 5);
}
writeFileSync('assets/course/woodland.json', JSON.stringify(output) + '\n');
