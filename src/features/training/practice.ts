import { drills } from '../../data/mock.ts';
import { pendingReview } from '../play/accuracy.ts';
import { isPersonal } from '../play/golf.ts';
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
