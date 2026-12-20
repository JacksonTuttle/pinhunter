import { samples } from '../../data/mock.ts';
import { dateLabel, isDemo, isPersonal, type Length, type Round } from './golf.ts';

export const sources = ['My rounds', 'Practice', 'Demo'] as const;
export type Source = (typeof sources)[number];
export const periods = ['Last 5', 'Last 10', 'All'] as const;
export type Period = (typeof periods)[number];

// Both screens receive newest-first rounds already separated by source.
// Apply length before taking the last N, even if the player alternates lengths.
export function roundSelection(rounds: Round[], length: Length | 'All', period: Period) {
  const matching = length === 'All' ? rounds : rounds.filter((r) => r.scores.length === length);
  return period === 'All' ? matching : matching.slice(0, period === 'Last 5' ? 5 : 10);
}

export function hasTrend(rounds: Round[]) {
  const first = rounds[0];
  if (!first || rounds.length < 2) return false;
  const day = dateLabel(first.date);
  return rounds.some((round) => dateLabel(round.date) !== day);
}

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
