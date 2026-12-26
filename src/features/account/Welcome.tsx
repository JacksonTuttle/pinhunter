import { useState, useRef } from 'react';
import { ScrollView, View, useWindowDimensions, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useGame } from '@/services/GameProvider';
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
  const { commit } = useGame();
  const { member, dismissSignOut } = useAccount();
  const saving = useRef(false);
  const [busy, setBusy] = useState(false),
    [error, fail] = useState(false);
  async function open(path: WelcomePath) {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    if (await commit((d) => ({ ...d, welcomed: true }))) {
      dismissSignOut();
      router.replace(path);
    } else {
      saving.current = false;
      setBusy(false);
      fail(true);
    }
  }
  return <WelcomeView member={!!member} busy={busy} error={error} open={open} />;
}

export function WelcomeView({
  member = false,
  busy = false,
  error = false,
  open,
  exitPreview,
}: {
  member?: boolean;
  busy?: boolean;
  error?: boolean;
  open: (path: WelcomePath) => void;
  exitPreview?: () => void;
}) {
  const { height } = useWindowDimensions();
  const offerLogin = accountsEnabled && !member;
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
          minHeight: Math.max(top + 155, height * (height < 720 ? 0.31 : 0.42)),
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
            Plan your shot.
          </Txt>
          <Txt>
            Scout a hole in 3D, get GPS yardages and keep score offline. Turn on location when
            you’re ready.
          </Txt>
          <FirstRoundGuide onOpenChange={setReading} />
        </View>
        <View style={{ gap: space.sm }}>
          {error && (
            <Txt color={c.danger} accessibilityRole="alert">
              Couldn’t save setup. Check storage and try again.
            </Txt>
          )}
          <Button
            disabled={busy}
            label={
              offerLogin ? 'Sign in or create account' : member ? 'Go to Home' : 'Continue as guest'
            }
            onPress={() => open(offerLogin ? '/account' : '/')}
          />
          {offerLogin && (
            <Button secondary disabled={busy} label="Continue as guest" onPress={() => open('/')} />
          )}
          <View style={[styles.between, { flexWrap: 'wrap' }]}>
            {(!offerLogin || exitPreview) && (
              <Tap
                disabled={busy}
                style={{ justifyContent: 'center' }}
                onPress={() => open('/edit-profile')}
              >
                <Txt variant="strong" color={c.gold}>
                  {member ? 'Edit profile' : 'Set up profile'}
                </Txt>
              </Tap>
            )}
            <Tap disabled={busy} style={{ justifyContent: 'center' }} onPress={() => open('/bag')}>
              <Txt variant="strong" color={c.gold}>
                Review your bag
              </Txt>
            </Tap>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}
