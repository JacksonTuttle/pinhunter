import { drills } from '../../data/mock.ts';
import { pendingReview } from '../play/accuracy.ts';
import { isPersonal, courseIndex, type Round } from '../play/golf.ts';
import { eligibleRecap } from '../play/recap.ts';
import { holesFor } from '../play/yardages.ts';
import { type Progress, toggle } from '../../services/progress.ts';

export type Drill = (typeof drills)[number];
export const goal = drills.reduce((n, d) => n + d.minutes, 0);
export function completedSteps(drill: Drill, steps: string[]) {
  return drill.steps.filter((_, i) => steps.includes(drill.id + i)).length;
}

export function markStep(data: Progress, drill: Drill, index: number, date: string): Progress {
  const steps = toggle(data.steps, drill.id + index);
  const practiceLog = [...(data.practiceLog ?? [])];
  if (completedSteps(drill, steps) === drill.steps.length) {
    practiceLog.push({ date, minutes: drill.minutes, drill: drill.id });
  } else if (completedSteps(drill, data.steps) === drill.steps.length) {
    const last = practiceLog.findLastIndex((entry) => entry.drill === drill.id);
    if (last >= 0) practiceLog.splice(last, 1);
  }
  return { ...data, steps, practiceLog };
}

export function weekMinutes(data: Progress, now: Date) {
  const start = new Date(now);
  start.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  start.setHours(0, 0, 0, 0);
  return (data.practiceLog ?? []).reduce((sum, entry) => {
    const time = Date.parse(entry.date);
    return time >= start.getTime() && time <= now.getTime() ? sum + entry.minutes : sum;
  }, 0);
}

// Practice cues use explicit, completed results. A GPS suggestion is never
// evidence of a miss until the golfer reviews it.
export function practiceFocus(rounds: readonly Round[]) {
  let putts = 0,
    holes = 0;
  const fairway = { miss: 0, logged: 0 },
    green = { miss: 0, logged: 0 };
  for (const round of rounds) {
    if (!eligibleRecap(round)) continue;
    const layout = holesFor(round.card);
    round.scores.forEach((s, i) => {
      holes++;
      if (s.putts >= 3) putts++;
      if (
        s.fairway !== undefined &&
        !pendingReview(s, 'fairway') &&
        layout[courseIndex(round, i)]!.par > 3
      ) {
        fairway.logged++;
        if (!s.fairway) fairway.miss++;
      }
      if (s.gir !== undefined && !pendingReview(s, 'gir')) {
        green.logged++;
        if (!s.gir) green.miss++;
      }
    });
  }
  if (putts >= 2 && putts * 9 >= holes)
    return {
      drill: drills[0]!,
      reason:
        'Three or more putts on ' + putts + ' of ' + holes + ' holes. Work on speed from distance.',
    };
  if (fairway.logged >= 4 && fairway.miss * 2 >= fairway.logged)
    return {
      drill: drills[2]!,
      reason:
        'Missed ' +
        fairway.miss +
        ' of ' +
        fairway.logged +
        ' recorded fairways. Pick a target and rehearse a steady tee shot.',
    };
  if (green.logged >= 5 && green.miss * 2 >= green.logged)
    return {
      drill: drills[1]!,
      reason:
        'Missed ' +
        green.miss +
        ' of ' +
        green.logged +
        ' recorded greens in regulation. Practice landing at different distances.',
    };
  return null;
}

export function recommend(data: Progress) {
  const open = drills.filter((d) => completedSteps(d, data.steps) < d.steps.length);
  const recent = data.rounds.find(isPersonal)?.scores ?? [];
  if (recent.some((s) => s.putts >= 3) && open.includes(drills[0]!))
    return { drill: drills[0]!, reason: 'You had a three-putt or more last round. Work on pace.' };
  if (
    recent.some((s) => s.fairway === false && !pendingReview(s, 'fairway')) &&
    open.includes(drills[2]!)
  )
    return {
      drill: drills[2]!,
      reason: 'You missed a fairway last round. Practice your tee shot.',
    };
  if (recent.some((s) => s.gir === false && !pendingReview(s, 'gir')) && open.includes(drills[1]!))
    return {
      drill: drills[1]!,
      reason: 'You missed a green last round. Practice distance control.',
    };
  return {
    drill: open[0] ?? drills[0]!,
    reason: open.length ? open[0]!.goal : 'All three drills complete.',
  };
}
