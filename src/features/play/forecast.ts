import { distribution, outcome, type Direction, type Outcome, type Target } from './accuracy.ts';
import { courseIndex, isPersonal, isScored, type Round, type InProgress } from './golf.ts';
import { holesFor, siteIndex } from './yardages.ts';

export const minimum = 5;
const recentLimit = 40;

// A transparent, local baseline for a binary outcome. The Beta(1,1) prior
// contributes one hit and one miss. Direction is conditional on a miss.
export function forecast(rounds: Round[], active: InProgress, key: Target) {
  const index = courseIndex(active, active.index);
  const recent: Outcome[] = [],
    same: Outcome[] = [];
  function collect(round: Round, end: number) {
    if (!round.card || !active.card || !isPersonal(round)) return;
    for (let i = end - 1; i >= 0; i--) {
      if (round === active && !isScored(round, i)) continue;
      const value = outcome(round, i, key);
      if (!value) continue;
      if (recent.length < recentLimit) recent.push(value);
      if (
        siteIndex(round.card, courseIndex(round, i)) === siteIndex(active.card, index) &&
        round.card.tee === active.card.tee &&
        round.card.version === active.card.version &&
        (index !== 10 || round.card.short11 === active.card.short11) &&
        same.length < recentLimit
      )
        same.push(value);
    }
  }
  if (key === 'gir' || holesFor(active.card)[index]!.par !== 3) {
    collect(active, active.index);
    for (const round of rounds) {
      if (round.id !== active.id) collect(round, round.scores.length);
      if (same.length >= recentLimit) break;
    }
  }
  const specific = same.length >= minimum;
  const stats = distribution(specific ? same : recent);
  const hitChance =
    stats.count >= minimum ? Math.round(((stats.hits + 1) * 100) / (stats.count + 2)) : null;
  const leaders = stats.cells.slice().sort((a, b) => b.count - a.count);
  const first = leaders[0]!;
  const likely =
    hitChance !== null &&
    first.count >= 3 &&
    first.count > leaders[1]!.count &&
    first.count * 2 >= stats.misses;
  return { key, specific, stats, hitChance, miss: likely ? first : null };
}
export type Forecast = ReturnType<typeof forecast>;

// The drawing communicates direction only. These proportions have no distance units.
export function deviation(direction?: Direction) {
  const name = direction?.toLowerCase() ?? '';
  return {
    side: name.includes('left') ? -1 : name.includes('right') ? 1 : 0,
    depth: name.includes('short') ? -1 : name.includes('long') ? 1 : 0,
  };
}
