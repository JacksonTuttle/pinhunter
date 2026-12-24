import { cardSummary } from '../play/scoring.ts';
import { type InProgress, isPersonal, totals, type Length, type Round } from '../play/golf.ts';
import type { Link, Member } from '../../services/friends.ts';

// A result is a distinct score to par, deliberately independent of the local
// round ID (which contains a date). Reposting the same result is idempotent.
export interface SharedScore {
  holes: Length;
  relative: number;
}

export function validSharedScore(value: unknown): value is SharedScore {
  if (!value || typeof value !== 'object') return false;
  const { holes, relative } = value as Partial<SharedScore>;
  return (
    Object.keys(value).length === 2 &&
    (holes === 9 || holes === 18) &&
    typeof relative === 'number' &&
    Number.isInteger(relative) &&
    relative >= -4 * holes &&
    relative <= 17 * holes
  );
}

export function scoreKey(score: SharedScore) {
  if (!validSharedScore(score)) throw new Error('invalid-result');
  return score.holes + '_' + score.relative;
}

export function shareableRounds(rounds: Round[], holes: Length) {
  // Local history is newest first. Offer each shareable value just once.
  const seen = new Set<number>();
  return rounds.flatMap((round) => {
    if (
      !round.card ||
      !isPersonal(round) ||
      'index' in round ||
      round.scores.length !== holes ||
      round.scores.some((score) => score.shots?.length)
    )
      return [];
    const score = { holes, relative: totals(round).relative };
    if (seen.has(score.relative)) return [];
    seen.add(score.relative);
    return [{ round, score }];
  });
}

export type PublishedScore = SharedScore & { published?: number };
export type SharedResults = Map<string, PublishedScore[]>;

export type LiveScore = SharedScore & { through: number };
export function liveScore(round: InProgress | null): LiveScore | undefined {
  if (!round?.card || !isPersonal(round) || round.scores.some((s) => s.shots?.length)) return;
  const { count, relative } = cardSummary(round, true);
  if (count) return { holes: round.length, through: count, relative };
}
export function username(input: string) {
  const handle = input.trim().replace(/^@/, '').toLowerCase();
  if (!/^[a-z][a-z0-9_]{2,19}$/.test(handle)) throw Error('invalid-handle');
  return handle;
}
export const periods = ['Week', 'Month', 'All time'] as const;
export type Period = (typeof periods)[number];

// Periods refer to publication, not the private date on a scorecard.
// A single UTC boundary keeps the standings the same for traveling golfers.
export function inPeriod(results: SharedResults, period: Period, now: number): SharedResults {
  if (period === 'All time') return results;
  const date = new Date(now);
  const start = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    period === 'Month' ? 1 : date.getUTCDate() - ((date.getUTCDay() + 6) % 7),
  );
  return new Map(
    Array.from(results, ([uid, scores]) => [
      uid,
      scores.filter((s) => s.published !== undefined && s.published >= start && s.published <= now),
    ]),
  );
}
export function recentPosts(links: Link[], results: SharedResults, holes: Length) {
  return links
    .filter((l) => l.kind === 'friend')
    .flatMap((link) =>
      (results.get(link.peer) ?? []).flatMap((score) =>
        score.holes === holes && score.published
          ? [
              {
                peer: link.peer,
                name: link.name,
                relative: score.relative,
                published: score.published,
              },
            ]
          : [],
      ),
    )
    .sort((a, b) => b.published - a.published)
    .slice(0, 6);
}

// Shared posts are distinct scores. Their publication order cannot reconstruct
// rounds played, win counts or a player's scoring average.
export function compareFriends(
  me: Member,
  links: Link[],
  peer: string,
  results: SharedResults,
  holes: Length,
) {
  const friend = links.find((l) => l.kind === 'friend' && l.peer === peer);
  if (!friend || peer === me.uid) return null;
  function summary(uid: string) {
    const scores = (results.get(uid) ?? []).filter((s) => s.holes === holes);
    const latest = scores
      .filter((s) => s.published !== undefined)
      .sort((a, b) => b.published! - a.published!)[0];
    return { best: scores.length ? Math.min(...scores.map((s) => s.relative)) : undefined, latest };
  }
  const mine = summary(me.uid),
    theirs = summary(peer);
  const difference =
    mine.best !== undefined && theirs.best !== undefined ? mine.best - theirs.best : undefined;
  return { mine, theirs, difference, friend };
}

export function standings(me: Member, links: Link[], results: SharedResults, holes: Length) {
  const players = [
    me,
    ...links
      .filter((link) => link.kind === 'friend')
      .map(({ peer, name }) => ({ uid: peer, name })),
  ];
  const rows = players
    .flatMap(({ uid, name }) => {
      const values = results
        .get(uid)
        ?.filter((s) => s.holes === holes)
        .map((s) => s.relative);
      if (!values?.length) return [];
      return [{ uid, name, relative: Math.min(...values) }];
    })
    .sort(
      (a, b) =>
        a.relative - b.relative || a.name.localeCompare(b.name) || a.uid.localeCompare(b.uid),
    );
  let rank = 0;
  return rows.map((row, i) => {
    if (row.relative !== rows[i - 1]?.relative) rank = i + 1;
    const tied = rank !== i + 1 || row.relative === rows[i + 1]?.relative;
    return { ...row, rank, tied };
  });
}
