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
export function profileView(
  data: Progress,
  member: AccountName | null,
  enabled: boolean,
): ProfileView {
  if (member)
    return { data, profile: data.profile ?? { name: accountName(member) }, anonymous: false };
  if (!enabled) return { data, profile: data.profile, anonymous: false };
  // Keep any older guest identity in its original save for an explicit import.
  // Expose no personal details to screens, even on the first render after logout.
  return { data: data.profile ? { ...data, profile: undefined } : data, anonymous: true };
}
