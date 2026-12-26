// Only the welcome page, course scouting, sign-in and support are public.
// Explicit lists let the route coverage test flag newly added screens.
export const publicScreens = ['(tabs)', 'welcome', 'account', 'scout', 'help'] as const;
export const memberScreens = [
  'active-round',
  'bag',
  'course-corrections',
  'demo-stats',
  'edit-profile',
  'event',
  'friends',
  'gps-test',
  'history',
  'notifications',
  'onboarding-preview',
  'practice-log',
  'profile',
  'round-backups',
  'scorecard',
  'shot-practice',
  'team-match',
  'virtual-round',
] as const;
export const memberTabs = ['stats', 'play', 'events', 'training'] as const;
