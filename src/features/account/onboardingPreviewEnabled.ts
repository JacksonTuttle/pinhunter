// The beta inherits the internal preview flag. Store profiles explicitly opt out.
export const onboardingPreviewEnabled =
  __DEV__ || process.env.EXPO_PUBLIC_ONBOARDING_PREVIEW === '1';
