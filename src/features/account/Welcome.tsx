import { useState } from 'react';
import { ScrollView, View, useWindowDimensions, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Redirect, router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { ScoutCourses } from '../courses/ScoutCourses';
import { accountsEnabled } from '@/services/accounts';
import { Brand } from '@/ui/Brand';
import { Button, Tap, Txt, styles } from '@/ui/components';
import { colors as c, space } from '@/ui/theme';
import { defaultCard } from '../play/yardages';
import { mapHoles, imageryCredit } from '../terrain/land';
import { CourseIntro } from './CourseIntro';
import { FirstRoundGuide } from './FirstRoundGuide';
import { useAccount } from './AccountProvider';

export type WelcomePath = '/' | '/account' | '/edit-profile' | '/bag';

export default function Welcome() {
  const { member, dismissSignOut } = useAccount();
  if (member) return <Redirect href="/" />;
  return (
    <WelcomeView
      open={() => {
        dismissSignOut();
        router.push('/account');
      }}
    />
  );
}

export function WelcomeView({
  open,
  exitPreview,
}: {
  open: (path: WelcomePath) => void;
  exitPreview?: () => void;
}) {
  const { height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const hole = mapHoles(defaultCard)[0]!;
  const [reading, setReading] = useState(false);
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ flexGrow: 1, paddingBottom: bottom + space.lg }}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={{
          minHeight: Math.max(top + 155, height * (height < 720 ? 0.39 : 0.49)),
          backgroundColor: c.navy,
          overflow: 'hidden',
        }}
      >
        <CourseIntro hole={hole} paused={reading} />
        <LinearGradient
          colors={['#07131DE6', '#07131D0A', '#07131D40', c.navy]}
          locations={[0, 0.33, 0.6, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View
          style={[
            styles.content,
            {
              flex: 1,
              paddingTop: top + space.lg,
              justifyContent: 'space-between',
              alignItems: 'flex-start',
            },
          ]}
        >
          {exitPreview ? (
            <View style={[styles.between, { width: '100%', flexWrap: 'wrap' }]}>
              <Brand />
              <Tap onPress={exitPreview} style={{ justifyContent: 'center' }}>
                <Txt variant="strong" color={c.lightGold}>
                  Exit preview
                </Txt>
              </Tap>
            </View>
          ) : (
            <Brand />
          )}
          <Txt variant="caption" color={c.secondary}>
            Eagle Hills · Hole 1 · {imageryCredit(hole.land)}
            {'\n'}USGS terrain · © OpenStreetMap contributors
          </Txt>
        </View>
      </View>
      <View
        style={[
          styles.content,
          { flex: 1, justifyContent: 'space-between', gap: space.md, paddingTop: space.md },
        ]}
      >
        <View style={{ gap: space.sm }}>
          <Txt variant="hero" accessibilityRole="header">
            Explore in 3D
          </Txt>
          <Txt>Study each hole from the tee or measure a shot on the aerial map.</Txt>
          {exitPreview && <FirstRoundGuide onOpenChange={setReading} />}
        </View>
        <View style={{ gap: space.md }}>
          {exitPreview ? (
            <Button label="Scout a course" onPress={() => open('/')} />
          ) : (
            <ScoutCourses />
          )}
          {accountsEnabled && (
            <Button secondary label="Sign in or create account" onPress={() => open('/account')} />
          )}
          <Txt variant="caption" color={c.secondary} style={{ textAlign: 'center' }}>
            {accountsEnabled
              ? 'Sign in for Play, Stats, Events and Training.'
              : 'Course preview · Sign-in is unavailable in this build.'}
          </Txt>
          {!exitPreview && (
            <Tap
              style={{ alignSelf: 'center', justifyContent: 'center' }}
              onPress={() => router.push('/help')}
            >
              <Txt variant="caption" color={c.lightGold}>
                Help & privacy
              </Txt>
            </Tap>
          )}
        </View>
      </View>
    </ScrollView>
  );
}
