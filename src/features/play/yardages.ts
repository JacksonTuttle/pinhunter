// Omaha metro scorecards. See docs/COURSE_DATA.md for sources and cross-checks.
// Stored cards reference this edition. Keep its data intact when adding later editions.
export const tees = ['Black', 'White', 'Gold', 'Red'] as const;
const blueTees = ['Blue', 'White', 'Gold', 'Red'] as const;
const willowTees = ['Black', 'Blue', 'White', 'Green'] as const;
export const courses = {
  'indian-creek-2026': {
    id: 182967882,
    name: 'Indian Creek',
    fullName: 'The Club at Indian Creek',
    location: 'Elkhorn, NE',
    tees: ['Champ', 'Back', 'Middle', 'Forward'],
    source: 'https://indiancreekexperience.com/golf/',
    credit: 'The Club at Indian Creek',
  },
  'tiburon-2026': {
    id: 7802231,
    name: 'Tiburon',
    fullName: 'Tiburon Golf Club',
    location: 'Omaha, NE',
    tees: ['Gold', 'Black', 'Silver', 'Green', 'Red'],
    source: 'https://tiburongolf.com/scorecard/',
    credit: 'Tiburon Golf Club',
  },
  'stone-creek-2026': {
    id: 15670884,
    name: 'Stone Creek',
    fullName: 'Stone Creek Golf Course',
    location: 'Omaha, NE',
    tees: ['Black', 'Blue', 'White', 'Red'],
    source: 'https://www.golfstonecreek.com/wp-content/uploads/2023/03/Stone-Creek-Scorecard.pdf',
    credit: 'Stone Creek Golf Course',
  },
  'eagle-run-2026': {
    id: 183655347,
    name: 'Eagle Run',
    fullName: 'Eagle Run Golf Course',
    location: 'Omaha, NE',
    tees: ['Blue', 'White', 'Red'],
    source: 'https://www.eaglerungolf.com/wp-content/uploads/2019/02/eaglerun_scorecard.pdf',
    credit: 'Eagle Run Golf Course',
  },
  'river-wilds-2026': {
    id: 483073817,
    name: 'River Wilds',
    fullName: 'River Wilds Golf Club',
    location: 'Blair, NE',
    tees: blueTees,
    source: 'https://www.nebgolf.org/course-directory/river-wilds-golf-course/',
    credit: 'Nebraska Golf Association',
  },
  'quarry-oaks-2026': {
    id: 296308071,
    name: 'Quarry Oaks',
    fullName: 'Quarry Oaks Golf Club',
    location: 'Ashland, NE',
    tees: ['I', 'II', 'III', 'IV'],
    source: 'https://www.nebgolf.org/course-directory/quarry-oaks-golf-club/',
    credit: 'Nebraska Golf Association',
  },
  'eagle-hills-2026': {
    id: 184522769,
    name: 'Eagle Hills',
    fullName: 'Eagle Hills Golf Course',
    location: 'Papillion, NE',
    tees: tees,
    source: 'https://www.papillion.org/364/Course-Layout',
    credit: 'City of Papillion',
  },
  'tara-hills-2026': {
    id: 184516754,
    name: 'Tara Hills',
    fullName: 'Tara Hills Golf Course',
    location: 'Papillion, NE',
    tees: tees,
    source: 'https://www.papillion.org/442/Course-Layout',
    credit: 'City of Papillion',
  },
  'johnny-goodman-2026': {
    id: 184258394,
    name: 'Johnny Goodman',
    fullName: 'Johnny Goodman Golf Course',
    location: 'Omaha, NE',
    tees: blueTees,
    source: 'https://www.nebgolf.org/course-directory/johnny-goodman-golf-course/',
    credit: 'Nebraska Golf Association',
  },
  'willow-lakes-2026': {
    id: 189014298,
    name: 'Willow Lakes',
    fullName: 'Willow Lakes Golf Course',
    location: 'Bellevue, NE',
    tees: willowTees,
    source: 'https://www.nebgolf.org/course-directory/willow-lakes-golf-course/',
    credit: 'Nebraska Golf Association',
  },
  'benson-park-2026': {
    id: 186260134,
    name: 'Benson Park',
    fullName: 'Benson Park Golf Course',
    location: 'Omaha, NE',
    tees: blueTees,
    source: 'https://www.nebgolf.org/course-directory/benson-golf-course/',
    credit: 'Nebraska Golf Association',
  },
  'bay-hills-2026': {
    id: 978566328,
    name: 'Bay Hills',
    fullName: 'Bay Hills Golf Club',
    location: 'Plattsmouth, NE',
    tees: blueTees,
    source: 'https://www.nebgolf.org/course-directory/bay-hills-golf-club/',
    credit: 'Nebraska Golf Association',
  },
  'ashland-2026': {
    id: 321231225,
    name: 'Ashland',
    fullName: 'Ashland Golf Club',
    location: 'Ashland, NE',
    tees: tees,
    source: 'https://www.nebgolf.org/course-directory/ashland-golf-club/',
    credit: 'Nebraska Golf Association',
  },
} as const;
export type Tee = (typeof courses)[keyof typeof courses]['tees'][number];
const stoneNines = ['Sandstone', 'Greystone', 'Blackstone'] as const;
const runNines = ['The Links', 'The Meadows'] as const;
const indianNines = ['Red Feather', 'Black Bird', 'Gray Hawk'] as const;
const tiburonNines = ['Mako', 'Great White', 'Hammerhead'] as const;
export type Nine =
  | (typeof stoneNines)[number]
  | (typeof runNines)[number]
  | (typeof indianNines)[number]
  | (typeof tiburonNines)[number];
export interface Card {
  readonly routing?: Nine;
  /** Explicit holes 10–18 at a 27-hole venue. Older cards use the next nine. */
  readonly backNine?: Nine;
  readonly version: keyof typeof courses;
  readonly tee: Tee;
  readonly short11: boolean;
}
export interface Hole {
  readonly par: number;
  readonly yards: number;
}

function firstTee(version: Card['version']): Card {
  return { version, tee: courses[version].tees[0], short11: false };
}
export const defaultCard = firstTee('eagle-hills-2026');
export const taraCard = firstTee('tara-hills-2026');
export const goodmanCard = firstTee('johnny-goodman-2026');
export const willowCard = firstTee('willow-lakes-2026');
export const bensonCard = firstTee('benson-park-2026');
export const bayCard = firstTee('bay-hills-2026');
export const ashlandCard = firstTee('ashland-2026');
export const riverCard = firstTee('river-wilds-2026');
export const quarryCard = firstTee('quarry-oaks-2026');
export const stoneCard = firstTee('stone-creek-2026');
export const runCard = firstTee('eagle-run-2026');
export const indianCard = firstTee('indian-creek-2026');
export const tiburonCard = firstTee('tiburon-2026');
export const cards = [
  defaultCard,
  taraCard,
  goodmanCard,
  willowCard,
  bensonCard,
  bayCard,
  ashlandCard,
  riverCard,
  quarryCard,
  stoneCard,
  runCard,
  indianCard,
  tiburonCard,
];

// The on-disk scorecard and map packs store each physical nine exactly once.
export function nines(card: Pick<Card, 'version'>): readonly Nine[] {
  if (card.version === indianCard.version) return indianNines;
  if (card.version === tiburonCard.version) return tiburonNines;
  if (card.version === stoneCard.version) return stoneNines;
  if (card.version === runCard.version) return runNines;
  return [];
}

export function openingNine(card: Card) {
  return card.routing ?? nines(card)[0];
}

export function routeCard(card: Card, name?: string, back?: string): Card {
  const names = nines(card);
  const routing = names.find((nine) => nine === name);
  if (!routing) return card;
  const backNine = names.length === 3 ? names.find((nine) => nine === back) : undefined;
  const { version, tee, short11 } = card;
  return { version, tee, short11, routing, ...(backNine ? { backNine } : {}) };
}

export function venueLabel(card: Card) {
  if (nines(card).length === 3) return '27 holes';
  if (card.version === runCard.version) return 'Two 9-hole courses';
  return '18 holes';
}

export function nineAt(card: Card | undefined, index: number) {
  if (!card) return undefined;
  if (index < 0 || index >= 18) return undefined;
  const first = openingNine(card);
  if (!first || index < 9) return first;
  const names = nines(card);
  if (names.length !== 3) return undefined;
  // Preserve the original cyclic route on saved rounds and old Scout links.
  return card.backNine ?? names[(names.indexOf(first) + 1) % names.length];
}

export function routingLabel(card: Card | undefined, count: number) {
  const first = nineAt(card, 0);
  if (!first) return undefined;
  return count === 18 ? first + ' / ' + nineAt(card, 9) : first + ' · 9 holes';
}

export function nineLabel(card: Card | undefined, index: number) {
  const half = index < 9 ? 'Front nine' : 'Back nine';
  const name = nineAt(card, index);
  if (!name) return half;
  return nineAt(card, 0) === nineAt(card, 9) ? half + ' · ' + name : name;
}

export function siteIndex(card: Card, index: number) {
  const name = nineAt(card, index);
  return name ? nines(card).indexOf(name) * 9 + (index % 9) : index;
}

export function routed<T>(card: Card, rows: readonly T[]) {
  if (!nines(card).length) return rows;
  const count = card.version === runCard.version ? 9 : 18;
  return Array.from({ length: count }, (_, i) => rows[siteIndex(card, i)]!);
}

// Map and tee tables are immutable. Keep a stable slice per source and ordered
// pair so a render or tee change doesn't reset the map.
export function createRouteLookup<T>() {
  const cache = new WeakMap<readonly T[], Map<string, readonly T[]>>();
  return (card: Card, rows: readonly T[]) => {
    const front = openingNine(card);
    if (!front) return rows;
    const key = front + '/' + (nineAt(card, 9) ?? '');
    let layouts = cache.get(rows);
    if (!layouts) {
      layouts = new Map();
      cache.set(rows, layouts);
    }
    let ordered = layouts.get(key);
    if (!ordered) {
      ordered = routed(card, rows);
      layouts.set(key, ordered);
    }
    return ordered;
  };
}

export function teesFor(card: Card): readonly Tee[] {
  return courses[card.version].tees;
}

export function selectCard(base: Card, preferred?: string): Card {
  const tee = teesFor(base).find((name) => name === preferred) ?? base.tee;
  return { ...base, tee };
}
export function isCard(value: unknown): value is Card {
  if (
    typeof value !== 'object' ||
    !value ||
    !('version' in value) ||
    !('tee' in value) ||
    !('short11' in value)
  )
    return false;
  const base = cards.find((c) => c.version === value.version);
  return (
    !!base &&
    (!('routing' in value) || nines(base).some((name) => name === value.routing)) &&
    (!('backNine' in value) ||
      ('routing' in value &&
        nines(base).length === 3 &&
        nines(base).some((name) => name === value.backNine))) &&
    teesFor(base).some((t) => t === value.tee) &&
    typeof value.short11 === 'boolean' &&
    (!value.short11 || base.version === defaultCard.version)
  );
}

// City of Papillion course layout. Column order is par, Black, White, Gold, Red.
const rows = [
  [4, 384, 357, 319, 285],
  [4, 343, 298, 255, 228],
  [3, 155, 138, 118, 105],
  [4, 408, 383, 348, 298],
  [4, 386, 363, 305, 251],
  [3, 152, 122, 106, 92],
  [5, 490, 450, 415, 366],
  [4, 384, 361, 339, 316],
  [5, 490, 455, 420, 381],
  [4, 427, 378, 340, 309],
  [5, 529, 490, 450, 422],
  [3, 203, 173, 121, 111],
  [4, 354, 334, 304, 248],
  [5, 534, 497, 433, 334],
  [3, 163, 118, 104, 87],
  [4, 427, 396, 344, 305],
  [4, 371, 341, 308, 265],
  [4, 315, 280, 253, 212],
] as const;
const tara = [
  [4, 368, 328, 301, 276],
  [4, 385, 367, 352, 343],
  [3, 165, 148, 140, 135],
  [5, 503, 465, 445, 429],
  [3, 160, 145, 135, 127],
  [4, 405, 382, 379, 375],
  [4, 325, 300, 294, 289],
  [4, 385, 360, 345, 330],
  [4, 339, 315, 306, 295],
  [4, 387, 351, 330, 320],
  [4, 341, 295, 248, 240],
  [5, 513, 487, 350, 339],
  [3, 201, 176, 170, 137],
  [4, 378, 349, 339, 278],
  [3, 160, 138, 120, 76],
  [4, 387, 347, 315, 300],
  [4, 385, 343, 330, 300],
  [4, 373, 337, 326, 290],
] as const;
// Nebraska Golf Association. Par, Blue, White, Gold, Red.
const goodman = [
  [4, 375, 349, 329, 270],
  [5, 537, 514, 410, 380],
  [4, 387, 365, 339, 320],
  [3, 193, 172, 142, 118],
  [4, 434, 410, 377, 320],
  [4, 400, 375, 324, 304],
  [3, 160, 145, 130, 121],
  [5, 540, 519, 492, 395],
  [4, 429, 409, 374, 275],
  [4, 393, 361, 350, 254],
  [5, 499, 473, 452, 337],
  [4, 395, 372, 356, 316],
  [3, 203, 178, 154, 105],
  [4, 410, 394, 332, 235],
  [4, 416, 396, 286, 244],
  [5, 577, 557, 430, 395],
  [3, 138, 122, 115, 107],
  [4, 442, 411, 394, 295],
] as const;
// Willow Lakes. Par, Black, Blue, White, Green.
const willowRows = [
  [4, 425, 400, 378, 300],
  [4, 380, 341, 330, 307],
  [3, 166, 158, 128, 122],
  [5, 510, 485, 448, 423],
  [4, 391, 369, 353, 255],
  [4, 426, 391, 367, 357],
  [3, 194, 157, 140, 123],
  [4, 420, 380, 365, 352],
  [5, 526, 484, 474, 407],
  [4, 460, 425, 400, 305],
  [3, 192, 164, 149, 138],
  [5, 514, 475, 452, 401],
  [5, 553, 498, 471, 445],
  [4, 463, 381, 351, 336],
  [3, 174, 161, 147, 141],
  [3, 180, 152, 138, 123],
  [4, 338, 318, 312, 300],
  [5, 538, 509, 470, 453],
] as const;
// Benson Park. Par, Blue, White, Gold, Red.
const bensonRows = [
  [4, 439, 385, 308, 308],
  [4, 395, 350, 350, 301],
  [5, 505, 484, 419, 401],
  [3, 178, 163, 148, 148],
  [4, 469, 443, 378, 359],
  [3, 145, 120, 120, 100],
  [4, 368, 368, 325, 283],
  [5, 478, 478, 451, 438],
  [4, 390, 374, 248, 248],
  [4, 425, 425, 402, 402],
  [5, 460, 460, 438, 374],
  [4, 364, 327, 284, 260],
  [3, 193, 170, 149, 149],
  [4, 411, 387, 305, 267],
  [5, 561, 532, 435, 405],
  [3, 158, 132, 132, 103],
  [4, 415, 395, 289, 289],
  [4, 348, 325, 325, 311],
] as const;
// Bay Hills. Par, Blue, White, Gold, Red.
// Red 4 uses the independently listed 269, consistent with both published totals.
const bayRows = [
  [4, 360, 337, 315, 285],
  [4, 387, 345, 329, 285],
  [5, 465, 452, 400, 357],
  [4, 319, 303, 292, 269],
  [4, 385, 373, 346, 295],
  [5, 544, 522, 450, 389],
  [3, 161, 146, 123, 96],
  [4, 341, 318, 280, 228],
  [3, 229, 208, 160, 139],
  [5, 526, 512, 504, 421],
  [3, 178, 145, 137, 130],
  [4, 330, 320, 313, 252],
  [4, 374, 360, 343, 323],
  [4, 385, 365, 355, 279],
  [4, 407, 388, 369, 274],
  [5, 500, 465, 440, 415],
  [3, 181, 153, 126, 111],
  [4, 339, 316, 306, 255],
] as const;
// River Wilds. Par, Blue, White, Gold, Red.
const riverRows = [
  [4, 325, 316, 260, 254],
  [4, 384, 353, 315, 309],
  [5, 510, 490, 432, 369],
  [3, 174, 162, 130, 124],
  [4, 420, 411, 358, 352],
  [5, 526, 504, 418, 418],
  [3, 147, 117, 112, 107],
  [4, 389, 364, 294, 289],
  [4, 402, 384, 327, 322],
  [4, 408, 391, 322, 317],
  [4, 355, 340, 294, 289],
  [5, 486, 471, 390, 385],
  [5, 518, 503, 440, 427],
  [3, 155, 132, 110, 110],
  [4, 385, 355, 345, 323],
  [4, 424, 392, 338, 333],
  [3, 215, 175, 129, 129],
  [4, 339, 323, 290, 284],
] as const;
// Quarry Oaks. Par, I, II, III, IV.
const quarryRows = [
  [4, 410, 385, 360, 289],
  [4, 382, 346, 317, 275],
  [4, 446, 406, 370, 312],
  [3, 176, 149, 124, 83],
  [4, 381, 355, 326, 290],
  [5, 502, 487, 431, 342],
  [4, 458, 396, 366, 247],
  [3, 208, 188, 163, 127],
  [5, 548, 507, 481, 295],
  [4, 440, 409, 392, 260],
  [3, 203, 173, 154, 128],
  [5, 569, 524, 476, 430],
  [4, 486, 415, 386, 294],
  [4, 424, 395, 361, 270],
  [3, 220, 183, 135, 75],
  [4, 443, 414, 402, 309],
  [4, 394, 376, 320, 285],
  [5, 523, 496, 471, 410],
] as const;
// Ashland. Par, Black, White, Gold, Red.
const ashlandRows = [
  [5, 439, 424, 390, 312],
  [3, 156, 141, 134, 129],
  [5, 528, 486, 441, 391],
  [4, 418, 404, 391, 314],
  [4, 346, 335, 330, 323],
  [4, 407, 394, 380, 310],
  [4, 320, 305, 290, 286],
  [4, 371, 359, 345, 282],
  [3, 179, 142, 130, 126],
  [4, 372, 355, 341, 285],
  [3, 185, 166, 150, 146],
  [5, 493, 481, 467, 403],
  [3, 166, 155, 100, 100],
  [4, 380, 365, 348, 271],
  [3, 192, 178, 164, 159],
  [4, 375, 358, 339, 266],
  [5, 501, 481, 459, 390],
  [4, 414, 404, 385, 323],
] as const;
// Sandstone, Greystone, Blackstone. Par, Black, Blue, White, Red.
const stoneRows = [
  [4, 369, 337, 297, 268],
  [5, 518, 490, 454, 402],
  [3, 142, 127, 100, 85],
  [4, 383, 358, 312, 283],
  [5, 485, 474, 430, 385],
  [3, 200, 170, 140, 108],
  [4, 372, 345, 297, 265],
  [4, 359, 330, 291, 256],
  [4, 319, 304, 267, 236],
  [4, 351, 345, 289, 238],
  [5, 518, 500, 444, 413],
  [4, 384, 372, 325, 274],
  [4, 375, 357, 326, 273],
  [3, 140, 132, 106, 95],
  [4, 354, 337, 304, 239],
  [5, 491, 465, 426, 378],
  [3, 150, 140, 106, 86],
  [4, 343, 317, 280, 259],
  [4, 414, 385, 357, 298],
  [3, 160, 148, 102, 94],
  [4, 435, 414, 355, 318],
  [4, 349, 339, 291, 248],
  [4, 300, 287, 247, 213],
  [5, 541, 518, 479, 441],
  [4, 346, 311, 275, 247],
  [3, 140, 127, 98, 90],
  [5, 488, 456, 409, 386],
] as const;
// The Links, The Meadows. Par, Blue, White, Red. Sum the hole lengths.
const runRows = [
  [3, 193, 177, 118],
  [4, 331, 303, 288],
  [3, 136, 119, 102],
  [4, 325, 309, 290],
  [3, 168, 137, 129],
  [4, 257, 239, 219],
  [3, 171, 140, 104],
  [4, 280, 263, 250],
  [4, 312, 296, 284],
  [3, 123, 121, 102],
  [3, 179, 137, 86],
  [3, 114, 102, 94],
  [3, 155, 137, 108],
  [3, 152, 140, 127],
  [3, 108, 108, 92],
  [3, 117, 117, 101],
  [3, 131, 108, 92],
  [3, 107, 107, 89],
] as const;
// Par, Champ, Back, Middle, Forward.
const indianRows = [
  // Red Feather
  [5, 564, 540, 517, 425],
  [4, 432, 400, 328, 287],
  [4, 415, 377, 365, 288],
  [4, 390, 354, 354, 307],
  [3, 201, 186, 155, 132],
  [5, 548, 497, 468, 397],
  [4, 368, 340, 319, 256],
  [3, 200, 160, 140, 112],
  [4, 423, 382, 330, 330],
  // Black Bird
  [4, 415, 391, 377, 323],
  [4, 454, 384, 364, 284],
  [4, 454, 394, 357, 295],
  [5, 562, 535, 516, 428],
  [3, 224, 197, 151, 127],
  [4, 460, 427, 351, 310],
  [5, 540, 502, 478, 410],
  [3, 210, 170, 158, 107],
  [4, 475, 396, 326, 276],
  // Gray Hawk
  [4, 461, 366, 330, 293],
  [5, 534, 520, 498, 425],
  [4, 435, 362, 321, 296],
  [3, 200, 180, 150, 114],
  [4, 465, 408, 380, 314],
  [5, 560, 536, 514, 469],
  [4, 456, 399, 345, 323],
  [3, 205, 160, 136, 136],
  [4, 459, 390, 324, 304],
] as const;

// Par, Gold, Black, Silver, Green, Red. Sum the published hole values.
const tiburonRows = [
  // Mako
  [4, 422, 392, 370, 345, 330],
  [4, 415, 375, 335, 335, 300],
  [4, 395, 380, 375, 365, 285],
  [5, 540, 515, 490, 455, 445],
  [4, 375, 360, 300, 300, 275],
  [3, 190, 175, 160, 160, 118],
  [4, 380, 360, 350, 310, 295],
  [3, 175, 155, 135, 135, 110],
  [5, 530, 485, 480, 455, 445],
  // Great White
  [4, 415, 390, 367, 367, 310],
  [4, 380, 345, 320, 285, 270],
  [3, 195, 165, 150, 150, 135],
  [5, 560, 530, 495, 416, 405],
  [4, 415, 390, 385, 305, 295],
  [4, 465, 445, 410, 325, 300],
  [3, 175, 155, 135, 135, 105],
  [5, 530, 515, 490, 450, 435],
  [4, 420, 395, 380, 325, 310],
  // Hammerhead
  [5, 570, 525, 515, 450, 435],
  [3, 200, 165, 155, 155, 100],
  [4, 415, 400, 360, 335, 295],
  [4, 380, 355, 330, 250, 235],
  [4, 410, 385, 370, 290, 275],
  [4, 400, 375, 350, 340, 277],
  [3, 165, 145, 135, 135, 130],
  [4, 395, 365, 335, 290, 275],
  [5, 545, 515, 490, 440, 425],
] as const;

const alternate11 = [499, 460, 420, 392] as const;
type Row = readonly [number, number, number, number, number?, number?];
function build(source: readonly Row[], base: Card, alternate = false) {
  const table = new Map<Tee, readonly Hole[]>();
  teesFor(base).forEach((tee, i) =>
    table.set(
      tee,
      source.map((row, n) => ({
        par: row[0],
        yards: alternate && n === 10 ? alternate11[i]! : row[i + 1]!,
      })),
    ),
  );
  return table;
}
const published = {
  'indian-creek-2026': build(indianRows, indianCard),
  'tiburon-2026': build(tiburonRows, tiburonCard),
  'stone-creek-2026': build(stoneRows, stoneCard),
  'eagle-run-2026': build(runRows, runCard),
  'eagle-hills-2026': build(rows, defaultCard),
  'tara-hills-2026': build(tara, taraCard),
  'johnny-goodman-2026': build(goodman, goodmanCard),
  'willow-lakes-2026': build(willowRows, willowCard),
  'benson-park-2026': build(bensonRows, bensonCard),
  'bay-hills-2026': build(bayRows, bayCard),
  'ashland-2026': build(ashlandRows, ashlandCard),
  'river-wilds-2026': build(riverRows, riverCard),
  'quarry-oaks-2026': build(quarryRows, quarryCard),
} satisfies Record<Card['version'], Map<Tee, readonly Hole[]>>;
const short = build(rows, defaultCard, true);

// Unversioned rounds retain their original pars and demo shot limits.
const practice: readonly Hole[] = (
  [
    [4, 381],
    [5, 523],
    [3, 168],
    [4, 408],
    [4, 355],
    [4, 394],
    [3, 183],
    [5, 540],
    [4, 421],
    [4, 386],
    [4, 361],
    [3, 174],
    [5, 515],
    [4, 402],
    [3, 161],
    [4, 411],
    [5, 536],
    [4, 389],
  ] satisfies [number, number][]
).map(([par, yards]): Hole => ({ par, yards }));

const routeHoles = createRouteLookup<Hole>();

export function holesFor(card: Card | undefined): readonly Hole[] {
  if (!card) return practice;
  const table =
    card.short11 && card.version === defaultCard.version ? short : published[card.version];
  const layout = table.get(card.tee);
  if (!layout) throw new Error('Tee unavailable at this course');
  return routeHoles(card, layout);
}

export function layout(count: number, card: Card | undefined, startHole: 1 | 10 = 1) {
  const holes = holesFor(card).slice(startHole - 1, startHole - 1 + count);
  return {
    holes,
    par: holes.reduce((n, h) => n + h.par, 0),
    yards: holes.reduce((n, h) => n + h.yards, 0),
  };
}

export function teeLabel(card: Card | undefined) {
  return card ? card.tee + ' tees' + (card.short11 ? ' · Short 11' : '') : 'Original demo';
}
