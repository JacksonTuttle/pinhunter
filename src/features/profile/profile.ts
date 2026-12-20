import { isCard, type Card } from '../play/yardages.ts';

export interface GolferProfile {
  name: string;
  home?: Card;
  handicap?: number;
}

export const nameLimit = 32;

export function validName(name: unknown): name is string {
  return (
    typeof name === 'string' &&
    name.length > 0 &&
    name.length <= nameLimit &&
    name === name.trim() &&
    !/\p{Cc}/u.test(name)
  );
}

// A plus handicap is stored below zero so that its golf notation survives edits.
function validHandicap(value: unknown): value is number {
  return typeof value === 'number' && value >= -9.9 && value <= 54 && Number.isInteger(value * 10);
}

export function handicapLabel(value: number) {
  return value < 0 ? '+' + Math.abs(value).toFixed(1) : value.toFixed(1);
}

export function readHandicap(input: string) {
  const text = input.trim().replace(',', '.');
  if (!text) return undefined;
  if (!/^\+?\d{1,2}(\.\d)?$/.test(text)) return null;
  const value = text.startsWith('+') ? -Number(text) : Number(text);
  return validHandicap(value) ? value : null;
}

export function validProfile(value: unknown): value is GolferProfile {
  return (
    typeof value === 'object' &&
    value !== null &&
    'name' in value &&
    validName(value.name) &&
    (!('home' in value) ||
      value.home === undefined ||
      (isCard(value.home) && !value.home.short11)) &&
    (!('handicap' in value) || value.handicap === undefined || validHandicap(value.handicap))
  );
}
