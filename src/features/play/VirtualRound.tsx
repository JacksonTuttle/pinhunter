import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGame } from '@/services/GameProvider';
import type { Progress } from '@/services/progress';
import { Screen, Tap, Txt, styles } from '@/ui/components';
import { colors as c } from '@/ui/theme';
import { defaultCard, type Card } from './yardages';
import { courseFor, dateLabel, roundMode, totals } from './golf';
import { RoundGame } from './ActiveRound';
import { RoundSetup } from './PlayScreen';
import { Scorecard } from './Scorecard';

export function VirtualRound({ bag, home }: { bag: Progress['bag']; home?: Card }) {
  const { data, update, saved } = useGame();
  const { top } = useSafeAreaInsets();
  const [stage, open] = useState<'setup' | 'play' | 'history'>('setup');
  const [selection, select] = useState<string>();
  const active = data.active;
  const cards = data.rounds.filter((r) => r.testMode);
  const chosen = cards.find((r) => r.id === selection) ?? cards[0];
  if (
    active &&
    (!active.card || !active.testMode || active.tournament || roundMode(active, true) !== 'test')
  )
    return (
      <Screen title="Virtual round" back demo={false}>
        <Txt>This practice round could not be opened safely.</Txt>
      </Screen>
    );
  if (stage === 'play' && active)
    return (
      <RoundGame
        onLeave={() => open('setup')}
        onFinish={() => {
          select(undefined);
          open('history');
        }}
      />
    );
  if (stage === 'history' && chosen)
    return (
      <Screen title="Virtual scorecards" back={() => open('setup')} demo={false}>
        <Txt color={c.lightGold}>Simulation · Excluded from your stats</Txt>
        <Txt variant="heading">{courseFor(chosen.card).name}</Txt>
        <Scorecard round={chosen} />
        {cards.map((r) => (
          <Tap
            accessibilityState={{ selected: chosen.id === r.id }}
            key={r.id}
            style={styles.between}
            onPress={() => select(r.id)}
          >
            <View style={{ flex: 1 }}>
              <Txt variant="strong" color={chosen.id === r.id ? c.lightGold : c.pearl}>
                {courseFor(r.card).name}
              </Txt>
              <Txt variant="caption">
                {dateLabel(r.date)} · {r.scores.length} holes
              </Txt>
            </View>
            <Txt variant="heading">{totals(r).strokes}</Txt>
          </Tap>
        ))}
      </Screen>
    );
  return (
    <View style={styles.screen}>
      <View style={[styles.content, styles.between, { paddingTop: top }]}>
        <Tap
          disabled={!saved}
          style={styles.row}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}
        >
          <Txt color={c.lightGold}>{saved ? 'Back to profile' : 'Saving…'}</Txt>
        </Tap>
        {chosen && (
          <Tap style={styles.row} onPress={() => open('history')}>
            <Txt>Scorecards</Txt>
          </Tap>
        )}
      </View>
      <RoundSetup
        key={active?.id ?? 'new'}
        home={home ?? defaultCard}
        virtualStart={() => {
          update((d) => ({ ...d, bag }));
          open('play');
        }}
      />
    </View>
  );
}
