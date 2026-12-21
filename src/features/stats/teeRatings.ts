import { nineAt, nines, routed, type Card, type Tee } from '../play/yardages.ts';

export const ratingSets = ['Men', 'Women'] as const;
export type RatingSet = (typeof ratingSets)[number];
type Ratings = Partial<Record<RatingSet, readonly [course: number, slope: number]>>;
type Edition = {
  tees: Partial<Record<Tee, Ratings>>;
  order: readonly number[];
  womenOrder?: readonly number[];
};

// Published 18-hole ratings and stroke allocation by hole. See docs/COURSE_DATA.md.
// Never substitute a different tee or rating set for a missing row.
const stoneOrder = [
  7, 3, 8, 1, 4, 5, 2, 6, 9, 6, 1, 3, 5, 9, 2, 4, 7, 8, 5, 8, 3, 2, 9, 1, 4, 6, 7,
];
// Use the printed allocation for Gray Hawk. The current web guide repeats rank 5.
const indianOrder = [
  5, 3, 6, 4, 9, 1, 8, 7, 2, 6, 5, 1, 3, 9, 2, 4, 8, 7, 6, 4, 3, 9, 2, 1, 5, 8, 7,
];
const tiburonOrder = [
  5, 4, 1, 3, 7, 8, 6, 9, 2, 5, 8, 6, 7, 4, 1, 9, 3, 2, 3, 7, 1, 5, 2, 8, 9, 6, 4,
];

// Keys are the first nine in the published order. Keep only ratings
// that match the hole totals. The men's Green rating including Great White
// is for a shorter layout.
const multiNine = {
  'stone-creek-2026': {
    order: stoneOrder,
    tees: {
      Sandstone: {
        Black: { Men: [70.3, 124] },
        Blue: { Men: [68.6, 118] },
        White: { Men: [65.5, 107] },
        Red: { Women: [66.8, 110] },
      },
      Greystone: {
        Black: { Men: [70.7, 124] },
        Blue: { Men: [69.4, 117] },
        White: { Men: [66, 108] },
        Red: { Women: [66.8, 110] },
      },
      Blackstone: {
        Black: { Men: [70.6, 125] },
        Blue: { Men: [68.8, 117] },
        White: { Men: [65.7, 106] },
        Red: { Women: [67.5, 108] },
      },
    },
  },
  'indian-creek-2026': {
    order: indianOrder,
    tees: {
      'Red Feather': {
        Champ: { Men: [76.3, 142] },
        Back: { Men: [73.1, 135] },
        Middle: { Men: [70.4, 128], Women: [75.7, 136] },
        Forward: { Men: [65.8, 117], Women: [70.5, 120] },
      },
      'Black Bird': {
        Champ: { Men: [76.7, 150] },
        Back: { Men: [72.9, 140] },
        Middle: { Men: [70.1, 131], Women: [75.8, 138] },
        Forward: { Men: [66, 122], Women: [70.9, 118] },
      },
      'Gray Hawk': {
        Champ: { Men: [76, 143] },
        Back: { Men: [72.6, 134] },
        Middle: { Men: [69.5, 134], Women: [75.5, 138] },
        Forward: { Men: [66, 124], Women: [70.6, 118] },
      },
    },
  },
  'tiburon-2026': {
    order: tiburonOrder,
    tees: {
      Mako: {
        Gold: { Men: [73.7, 131] },
        Black: { Men: [71.7, 125], Women: [77, 132] },
        Silver: { Men: [69.8, 122], Women: [74.8, 127] },
        Green: { Women: [71.9, 122] },
        Red: { Men: [65.1, 108], Women: [69.5, 115] },
      },
      'Great White': {
        Gold: { Men: [73.9, 132] },
        Black: { Men: [71.8, 129], Women: [77.5, 139] },
        Silver: { Men: [70, 125], Women: [75.3, 135] },
        Green: { Women: [71.2, 126] },
        Red: { Men: [64.1, 108], Women: [68.8, 117] },
      },
      Hammerhead: {
        Gold: { Men: [73.4, 132] },
        Black: { Men: [71.3, 128], Women: [76.7, 134] },
        Silver: { Men: [69.6, 123], Women: [74.5, 130] },
        Green: { Men: [67.4, 112], Women: [71.7, 124] },
        Red: { Men: [65.2, 108], Women: [68.9, 115] },
      },
    },
  },
} satisfies Record<string, { order: number[]; tees: Record<string, Edition['tees']> }>;

const editions: Record<
  Exclude<Card['version'], 'eagle-run-2026' | keyof typeof multiNine>,
  Edition
> = {
  'eagle-hills-2026': {
    tees: {
      Black: { Men: [71.7, 125] },
      White: { Men: [69.4, 118] },
      Gold: { Men: [66.5, 108], Women: [70.9, 117] },
      Red: { Women: [67.6, 108] },
    },
    order: [11, 13, 15, 9, 1, 17, 5, 7, 3, 6, 4, 18, 10, 2, 16, 12, 8, 14],
    womenOrder: [11, 13, 15, 7, 1, 17, 5, 9, 3, 10, 2, 18, 12, 4, 14, 8, 6, 16],
  },
  'tara-hills-2026': {
    tees: {
      Black: { Men: [70.3, 125], Women: [76.6, 130] },
      White: { Men: [67.9, 120], Women: [73.7, 123] },
      Gold: { Men: [66.1, 114], Women: [71.0, 119] },
      Red: { Men: [64.6, 112], Women: [68.8, 114] },
    },
    order: [10, 6, 18, 8, 16, 4, 14, 2, 12, 7, 5, 3, 15, 11, 17, 9, 13, 1],
    womenOrder: [10, 8, 16, 2, 18, 6, 14, 4, 12, 5, 13, 3, 15, 11, 17, 7, 9, 1],
  },
  'johnny-goodman-2026': {
    tees: {
      Blue: { Men: [73.2, 127] },
      White: { Men: [71.5, 124], Women: [78.0, 134] },
      Gold: { Men: [68.3, 116], Women: [73.9, 125] },
      Red: { Men: [63.7, 107], Women: [68.4, 114] },
    },
    order: [15, 7, 13, 5, 1, 9, 17, 11, 3, 10, 6, 16, 8, 12, 14, 4, 18, 2],
  },
  'willow-lakes-2026': {
    tees: {
      Black: { Men: [73.6, 133] },
      Blue: { Men: [70.4, 126] },
      White: { Men: [69.0, 122], Women: [74.5, 131] },
      Green: { Women: [70.9, 124] },
    },
    order: [3, 17, 9, 11, 5, 1, 13, 7, 15, 2, 14, 4, 6, 12, 10, 8, 18, 16],
  },
  'benson-park-2026': {
    tees: {
      Blue: { Men: [72.2, 124] },
      White: { Men: [70.3, 121] },
      Gold: { Men: [66.7, 108], Women: [71.5, 120] },
      Red: { Men: [65.2, 106], Women: [69.5, 117] },
    },
    order: [5, 9, 7, 15, 1, 17, 13, 11, 3, 8, 10, 14, 16, 2, 4, 18, 6, 12],
  },
  'bay-hills-2026': {
    tees: {
      Blue: { Men: [71.8, 125] },
      White: { Men: [70.4, 120], Women: [76.0, 131] },
      Gold: { Men: [68.3, 116], Women: [73.5, 126] },
      Red: { Men: [64.6, 112], Women: [69.5, 115] },
    },
    order: [9, 5, 17, 13, 1, 11, 15, 3, 7, 12, 14, 4, 10, 2, 8, 18, 6, 16],
  },
  'ashland-2026': {
    tees: {
      Black: { Men: [69.9, 126], Women: [75.9, 131] },
      White: { Men: [68.5, 122], Women: [74.2, 127] },
      Gold: { Men: [66.9, 116], Women: [72.2, 123] },
      Red: { Men: [62.9, 107], Women: [67.8, 114] },
    },
    order: [9, 17, 5, 1, 11, 3, 13, 7, 15, 10, 16, 12, 14, 8, 18, 2, 6, 4],
  },
  'river-wilds-2026': {
    tees: {
      Blue: { Men: [72.2, 128] },
      White: { Men: [70.3, 126] },
      Gold: { Men: [66.2, 111], Women: [71.5, 122] },
      Red: { Men: [65.4, 110], Women: [70.6, 120] },
    },
    order: [5, 7, 15, 11, 1, 13, 17, 3, 9, 4, 12, 14, 6, 18, 10, 2, 8, 16],
  },
  'quarry-oaks-2026': {
    tees: {
      I: { Men: [75.9, 144] },
      II: { Men: [73.0, 140] },
      III: { Men: [70.7, 129], Women: [75.9, 135] },
      IV: { Men: [64.8, 118], Women: [68.6, 120] },
    },
    order: [7, 13, 5, 17, 1, 15, 3, 9, 11, 6, 18, 14, 2, 8, 10, 4, 12, 16],
  },
};

function hasPairings(version: Card['version']): version is keyof typeof multiNine {
  return Object.hasOwn(multiNine, version);
}

export function teeRating(card: Card, set: RatingSet) {
  if (card.short11) return;
  if (card.version === 'eagle-run-2026') return;
  let edition: Edition;
  if (hasPairings(card.version)) {
    const group = multiNine[card.version];
    const pairs: Record<string, Edition['tees']> = group.tees;
    const first = nineAt(card, 0),
      second = nineAt(card, 9);
    if (!first || !second || first === second) return;
    // The two nines identify the rating in either order. Stroke allocation
    // below follows the order actually played, including a reversed pair.
    const names = nines(card);
    const published = names[(names.indexOf(first) + 1) % names.length] === second ? first : second;
    const tees = pairs[published];
    if (!tees) return;
    // Alternate odd and even indexes for the local 18-hole estimate.
    edition = {
      tees,
      order: routed(card, group.order).map((rank, i) => rank * 2 - (i < 9 ? 1 : 0)),
    };
  } else {
    edition = editions[card.version];
  }
  const pair = edition.tees[card.tee]?.[set];
  if (!pair) return;
  const [course, slope] = pair;
  const allocation = set === 'Women' && edition.womenOrder ? edition.womenOrder : edition.order;
  return { course, slope, allocation };
}
