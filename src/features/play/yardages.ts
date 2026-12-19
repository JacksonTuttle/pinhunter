// Omaha metro scorecards. See docs/COURSE_DATA.md for sources and cross-checks.
// Stored cards reference this edition. Keep its data intact when adding later editions.
export const tees = ['Black', 'White', 'Gold', 'Red'] as const;
const goodmanTees = ['Blue', 'White', 'Gold', 'Red'] as const;
export type Tee = (typeof tees)[number] | (typeof goodmanTees)[number];
export interface Card {
  readonly version: 'eagle-hills-2026' | 'tara-hills-2026' | 'johnny-goodman-2026';
  readonly tee: Tee;
  readonly short11: boolean;
}
export interface Hole {
  readonly par: number;
  readonly yards: number;
}

export const defaultCard: Card = { version: 'eagle-hills-2026', tee: 'Black', short11: false };

export const taraCard: Card = { ...defaultCard, version: 'tara-hills-2026' };

export const goodmanCard: Card = { version: 'johnny-goodman-2026', tee: 'Blue', short11: false };
export const cards = [defaultCard, taraCard, goodmanCard];
export function teesFor(card: Card): readonly Tee[] {
  return card.version === goodmanCard.version ? goodmanTees : tees;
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
const alternate11 = [499, 460, 420, 392] as const;
type Row = readonly [number, number, number, number, number];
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
  'eagle-hills-2026': build(rows, defaultCard),
  'tara-hills-2026': build(tara, taraCard),
  'johnny-goodman-2026': build(goodman, goodmanCard),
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

export function holesFor(card: Card | undefined): readonly Hole[] {
  if (!card) return practice;
  const table =
    card.short11 && card.version === defaultCard.version ? short : published[card.version];
  const layout = table.get(card.tee);
  if (!layout) throw new Error('Tee unavailable at this course');
  return layout;
}

export function layout(count: number, card: Card | undefined) {
  const holes = holesFor(card).slice(0, count);
  return {
    holes,
    par: holes.reduce((n, h) => n + h.par, 0),
    yards: holes.reduce((n, h) => n + h.yards, 0),
  };
}

export function teeLabel(card: Card | undefined) {
  return card ? card.tee + ' tees' + (card.short11 ? ' · Short 11' : '') : 'Original demo';
}
