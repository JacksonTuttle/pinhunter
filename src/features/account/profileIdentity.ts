import { initialProgress } from '../../services/progress.ts';
import { validName, type GolferProfile } from '../profile/profile.ts';
import type { Progress } from '../../services/progress.ts';

type AccountName = { displayName?: string; email: string };

// A private presentation fallback only. Do not seed the cloud archive while the
// golfer's saved profile may still be on its way from another device.
export function accountName(account: AccountName) {
  const name = account.displayName?.trim();
  if (validName(name)) return name;
  const emailName = account.email
    .split('@')[0]
    ?.split(/[+._\d-]/)[0]
    ?.trim();
  if (account.email.includes('@') && validName(emailName) && /^\p{L}+$/u.test(emailName)) {
    const label = emailName.charAt(0).toUpperCase() + emailName.slice(1);
    if (validName(label)) return label;
  }
  return 'Golfer';
}

export interface ProfileView {
  data: Progress;
  profile?: GolferProfile;
  anonymous: boolean;
}
export function profileView(data: Progress, member: AccountName | null): ProfileView {
  if (member)
    return { data, profile: data.profile ?? { name: accountName(member) }, anonymous: false };
  // Guest Scout can adjust the map for this session, without reading a saved game.
  return {
    data: data.adjustmentMode
      ? { ...initialProgress, adjustmentMode: data.adjustmentMode }
      : initialProgress,
    anonymous: true,
  };
}
