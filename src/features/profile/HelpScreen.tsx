import { useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Button, Screen, Txt, styles } from '@/ui/components';
import { colors } from '@/ui/theme';
import type { problemKind } from '@/services/diagnostics';
import { beta, sharedLogin } from '@/services/accounts';
import { helpSections, privacySections, supportEmail } from './support';

export function Contact({ issue }: { issue?: ReturnType<typeof problemKind> | 'Friends report' }) {
  const [failed, fail] = useState(false);
  const version = Constants.expoConfig?.version ?? 'unknown';
  const build = Constants.nativeBuildVersion;
  const details =
    'PinTheory ' +
    version +
    (build ? ' (' + build + ')' : '') +
    ' · ' +
    Platform.OS +
    (issue ? ' · ' + issue : '');
  return (
    <View style={styles.group}>
      <Txt variant="caption" color={colors.secondary} selectable>
        {details}
      </Txt>
      <Button
        secondary
        label={issue ? 'Report a problem' : 'Email support'}
        onPress={() => {
          void Linking.openURL(
            'mailto:' + supportEmail + '?subject=' + encodeURIComponent(details),
          ).catch(() => fail(true));
        }}
      />
      {failed && (
        <Txt accessibilityRole="alert">Couldn’t open your mail app. Copy the address below.</Txt>
      )}
      <Txt selectable color={colors.lightGold}>
        {supportEmail}
      </Txt>
    </View>
  );
}

export function HelpScreen({
  policy = false,
  report = false,
}: {
  policy?: boolean;
  report?: boolean;
}) {
  if (report && !policy)
    return (
      <Screen title="Report a problem" back compactTitle="Report a problem" demo={false}>
        <Txt>
          Tell support what happened and include the golfer’s @username if you know it. Leave out
          passwords, verification links and locations.
        </Txt>
        <Txt color={colors.secondary}>
          Review your email before sending. You can block a golfer in Friends to stop requests and
          sharing immediately.
        </Txt>
        <Contact issue="Friends report" />
      </Screen>
    );
  const title = policy ? 'Privacy policy' : 'Help & support';
  return (
    <Screen title={title} back compactTitle={title} demo={false}>
      {!policy && (
        <Button secondary label="Privacy policy" onPress={() => router.push('/help?policy=1')} />
      )}
      {(policy ? privacySections(beta || sharedLogin) : helpSections(sharedLogin)).map(
        ([heading, text]) => (
          <View key={heading} style={styles.group}>
            <Txt accessibilityRole="header" variant="subheading">
              {heading}
            </Txt>
            <Txt>{text}</Txt>
          </View>
        ),
      )}
      <Contact />
    </Screen>
  );
}
