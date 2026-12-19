export interface Club {
  name: string;
  yards: number;
}
export const maxClubs = 14;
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
      typeof item.yards !== 'number' ||
      !Number.isInteger(item.yards) ||
      item.yards < 1 ||
      item.yards > 500
    )
      return false;
    const key = item.name.toLowerCase();
    if (names.has(key)) return false;
    names.add(key);
  }
  return true;
}

export function recommendClub(bag: readonly Club[], remaining: number) {
  const sorted = [...bag].sort((a, b) => b.yards - a.yards);
  return sorted.find((club) => club.yards <= remaining + 5) ?? sorted.at(-1)!;
}
