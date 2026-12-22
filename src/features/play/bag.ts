export interface Club {
  name: string;
  yards: number | null;
}
export type CarryClub = Club & { yards: number };
export const maxClubs = 14;
export const starterBag: Club[] = [
  'Driver',
  '3-wood',
  '5-wood',
  '4-hybrid',
  '5-iron',
  '6-iron',
  '7-iron',
  '8-iron',
  '9-iron',
  'Pitching wedge',
  'Gap wedge',
  'Sand wedge',
  'Lob wedge',
  'Putter',
].map((name) => ({ name, yards: null }));
const numbered = (kind: string, numbers: number[]) => numbers.map((n) => n + '-' + kind);
const catalog = [
  { group: 'Woods', names: ['Driver', ...numbered('wood', [2, 3, 4, 5, 7, 9, 11])] },
  { group: 'Hybrids', names: numbered('hybrid', [2, 3, 4, 5, 6, 7]) },
  { group: 'Irons', names: numbered('iron', [1, 2, 3, 4, 5, 6, 7, 8, 9]) },
  {
    group: 'Wedges',
    names: [
      'Pitching wedge',
      'Gap wedge',
      'Sand wedge',
      'Lob wedge',
      ...[46, 48, 50, 52, 54, 56, 58, 60, 62, 64].map((n) => n + '° wedge'),
    ],
  },
  { group: 'Putting', names: ['Putter'] },
];

export function availableClubs(others: readonly string[]) {
  const taken = new Set(others.map((name) => name.trim().toLowerCase()));
  return catalog
    .map(({ group, names }) => ({
      group,
      names: names.filter((name) => !taken.has(name.toLowerCase())),
    }))
    .filter(({ names }) => names.length);
}

export function hasCarry(club: Club): club is CarryClub {
  return club.yards !== null;
}

export function validBag(value: unknown): value is Club[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > maxClubs) return false;
  const names = new Set<string>();
  for (const item of value as unknown[]) {
    if (
      !item ||
      typeof item !== 'object' ||
      !('name' in item) ||
      typeof item.name !== 'string' ||
      !item.name ||
      item.name.trim() !== item.name ||
      item.name.length > 28 ||
      !('yards' in item) ||
      (item.yards !== null &&
        (typeof item.yards !== 'number' ||
          !Number.isInteger(item.yards) ||
          item.yards < 1 ||
          item.yards > 500))
    )
      return false;
    const key = item.name.toLowerCase();
    if (names.has(key)) return false;
    names.add(key);
  }
  return true;
}

export function recommendClub(bag: readonly Club[], remaining: number) {
  const sorted = bag.filter(hasCarry).sort((a, b) => b.yards - a.yards);
  // With no carry estimates, start in manual aim with the first club in the bag.
  return sorted.find((club) => club.yards <= remaining + 5) ?? sorted.at(-1) ?? bag[0]!;
}

// Compare the displayed first leg, independently of how much is left to the green.
export function closestCarry(bag: readonly Club[], yards: number) {
  if (!Number.isFinite(yards) || yards <= 0) return undefined;
  let closest: CarryClub | undefined;
  let gap = Infinity;
  for (const club of bag) {
    if (!hasCarry(club)) continue;
    const difference = Math.abs(club.yards - yards);
    if (difference < gap || (difference === gap && closest && club.yards < closest.yards)) {
      closest = club;
      gap = difference;
    }
  }
  return closest;
}

export function carryDifference(carry: number, target: number) {
  const gap = carry - target;
  return gap === 0 ? 'Same carry' : Math.abs(gap) + (gap > 0 ? ' yd long' : ' yd short');
}
