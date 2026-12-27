import { useState } from 'react';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { ErrorBoundaryProps } from 'expo-router';
import { Button, Txt, styles } from '@/ui/components';
import { space } from '@/ui/theme';
import { problemKind } from '@/services/diagnostics';
import { Contact } from './HelpScreen';

// Keep exceptions, navigation arguments, scorecards and device identifiers out of reports.
export function GameError({ retry, error }: ErrorBoundaryProps) {
  const [busy, setBusy] = useState(false);
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.group,
          { padding: space.xl, flexGrow: 1, justifyContent: 'center' },
        ]}
      >
        <Txt variant="heading" accessibilityRole="alert">
          PinTheory couldn’t open this screen
        </Txt>
        <Txt>Try again, then check your last saved hole. Recent changes may be missing.</Txt>
        <Button
          label={busy ? 'Opening…' : 'Try again'}
          disabled={busy}
          onPress={() => {
            setBusy(true);
            void retry().catch(() => setBusy(false));
          }}
        />
        <Txt>
          Reporting opens an email with the issue type, app version and platform. Add what happened
          and review it before sending.
        </Txt>
        <Contact issue={problemKind(error)} />
      </ScrollView>
    </SafeAreaView>
  );
}
