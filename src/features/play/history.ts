import { samples } from '../../data/mock.ts';
import { isDemo, isPersonal, type Length, type Round } from './golf.ts';

export const sources = ['My rounds', 'Practice', 'Demo'] as const;
export type Source = (typeof sources)[number];

export function roundHistory(saved: Round[], source: Source = 'My rounds') {
  switch (source) {
    case 'Demo':
      return samples;
    case 'Practice':
      return saved.filter((round) => !isDemo(round) && round.practice);
    case 'My rounds':
      return saved.filter(isPersonal);
  }
}

export function latestLength(personal: Round[]): Length {
  return personal[0]?.scores.length === 9 ? 9 : 18;
}

export function findScorecard(saved: Round[], id: string) {
  return samples.find((r) => r.id === id) ?? saved.find((r) => r.id === id && !isDemo(r));
}
