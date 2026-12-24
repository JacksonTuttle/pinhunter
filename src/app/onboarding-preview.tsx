import { Redirect } from 'expo-router';
import { onboardingPreviewEnabled } from '@/features/account/onboardingPreviewEnabled';
import { OnboardingPreview } from '@/features/account/OnboardingPreview';

export default function PreviewRoute() {
  return onboardingPreviewEnabled ? <OnboardingPreview /> : <Redirect href="/profile" />;
}
