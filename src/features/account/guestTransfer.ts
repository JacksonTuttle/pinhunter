import { archive, personalScorecard } from '../../services/accountData.ts';
import { restoreMissing } from '../../services/roundBackup.ts';
import type { Progress } from '../../services/progress.ts';

// Preview the same bounded copy that will be committed after confirmation.
export function guestTransfer(current: Progress, guest: Progress, includeDraft = false) {
  const copy = archive(guest);
  const active = guest.active && personalScorecard(guest.active) ? guest.active : null;
  const plan = restoreMissing(current, { active, rounds: copy.rounds });
  // Earlier versions allowed a guest to leave a round in progress. Only move
  // a copy into the account when its owner explicitly chooses to resume it.
  const draft = includeDraft && plan.draft;
  const profile = !current.profile && !!copy.profile;
  const bag = !current.bag && !!copy.bag;
  const items = [
    plan.count > 0 && plan.count + ' personal ' + (plan.count === 1 ? 'round' : 'rounds'),
    draft && '1 unfinished round',
    profile && 'profile',
    bag && 'bag',
  ].filter(Boolean);
  return {
    canIncludeDraft: plan.draft,
    available: !!items.length,
    description: items.join(' · '),
    next: {
      ...plan.next,
      active: draft ? plan.next.active : current.active,
      ...(profile ? { profile: copy.profile } : {}),
      ...(bag ? { bag: copy.bag } : {}),
    },
  };
}
