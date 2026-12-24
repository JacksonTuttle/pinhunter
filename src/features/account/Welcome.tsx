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
import { CoursePortrait } from '../terrain/OverheadPhoto';
import { useAccount } from './AccountProvider';

export type WelcomePath = '/' | '/account' | '/edit-profile' | '/bag';

export default function Welcome() {
  const { commit } = useGame();
  const { member } = useAccount();
  const saving = useRef(false);
  const [busy, setBusy] = useState(false),
    [error, fail] = useState(false);
  async function open(path: WelcomePath) {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    if (await commit((d) => ({ ...d, welcomed: true }))) {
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
  const { top, bottom } = useSafeAreaInsets();
  const hole = mapHoles(defaultCard)[0]!;
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ flexGrow: 1, paddingBottom: bottom + space.lg }}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={{
          minHeight: Math.max(top + 158, height * 0.39),
          backgroundColor: c.navy,
          overflow: 'hidden',
        }}
      >
        <CoursePortrait hole={hole} />
        <LinearGradient
          colors={['#07131DD9', '#07131D20', c.navy]}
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
            Eagle Hills · {imageryCredit(hole.land)}
          </Txt>
        </View>
      </View>
      <View
        style={[
          styles.content,
          { flex: 1, justifyContent: 'space-between', gap: space.xl, paddingTop: space.md },
        ]}
      >
        <View style={styles.group}>
          <Txt variant="hero" accessibilityRole="header">
            Ready to play?
          </Txt>
          <Txt>
            Find a nearby course, check the yardage and keep score. Your maps and scorecard work
            offline.
          </Txt>
          <Txt color={c.secondary}>
            Location is optional. Use it to find courses or start GPS when you’re ready to play.
          </Txt>
        </View>
        <View style={{ gap: space.sm }}>
          {error && (
            <Txt color={c.danger} accessibilityRole="alert">
              Couldn’t save setup. Check storage and try again.
            </Txt>
          )}
          <Button
            disabled={busy}
            label={member ? 'Go to Home' : 'Continue as guest'}
            onPress={() => open('/')}
          />
          {accountsEnabled && !member && (
            <Button
              secondary
              disabled={busy}
              label="Sign in or create account"
              onPress={() => open('/account')}
            />
          )}
          <View style={[styles.between, { flexWrap: 'wrap' }]}>
            <Tap
              disabled={busy}
              style={{ justifyContent: 'center' }}
              onPress={() => open('/edit-profile')}
            >
              <Txt variant="strong" color={c.gold}>
                Set up profile
              </Txt>
            </Tap>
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
