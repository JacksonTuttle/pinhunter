import { useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Button, Screen, Txt, styles } from '@/ui/components';
import { colors } from '@/ui/theme';
import { support, privacy, supportEmail } from './support';

export function Contact({ issue = false }: { issue?: boolean }) {
  const [failed, fail] = useState(false);
  const version = Constants.expoConfig?.version ?? 'unknown';
  const build = Constants.nativeBuildVersion;
  const details =
    'PinHunter ' +
    version +
    (build ? ' (' + build + ')' : '') +
    ' · ' +
    Platform.OS +
    (issue ? ' · Screen failed to open' : '');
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

export function HelpScreen({ policy = false }: { policy?: boolean }) {
  const title = policy ? 'Privacy policy' : 'Help & support';
  return (
    <Screen title={title} back compactTitle={title} demo={false}>
      {!policy && (
        <Button secondary label="Privacy policy" onPress={() => router.push('/help?policy=1')} />
      )}
      {(policy ? privacy : support).map(([heading, text]) => (
        <View key={heading} style={styles.group}>
          <Txt accessibilityRole="header" variant="subheading">
            {heading}
          </Txt>
          <Txt>{text}</Txt>
        </View>
      ))}
      <Contact />
    </Screen>
  );
}
