import { archive } from '../../services/accountData.ts';
import { restoreMissing } from '../../services/roundBackup.ts';
import type { Progress } from '../../services/progress.ts';

// Preview the same bounded copy that will be committed after confirmation.
export function guestTransfer(current: Progress, guest: Progress) {
  const copy = archive(guest);
  const plan = restoreMissing(current, { active: null, rounds: copy.rounds });
  const profile = !current.profile && !!copy.profile;
  const bag = !current.bag && !!copy.bag;
  const items = [
    plan.count > 0 && plan.count + ' personal ' + (plan.count === 1 ? 'round' : 'rounds'),
    profile && 'profile',
    bag && 'bag',
  ].filter(Boolean);
  return {
    available: !!items.length,
    description: items.join(' · '),
    next: {
      ...plan.next,
      ...(profile ? { profile: copy.profile } : {}),
      ...(bag ? { bag: copy.bag } : {}),
    },
  };
}
