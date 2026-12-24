import { useState } from 'react';
import { View } from 'react-native';
import { Txt, Tap, styles } from '@/ui/components';
import { ChevronRight } from '@/ui/icons';
import { colors as c, space } from '@/ui/theme';
import type { Round } from '../play/golf';
import { practiceFocus } from './practice';
import { DrillSheet } from './TrainingScreen';

export function PracticeFocus({ rounds }: { rounds: readonly Round[] }) {
  const [open, setOpen] = useState(false);
  const tip = practiceFocus(rounds);
  if (!tip) return null;
  return (
    <View style={{ gap: space.sm }}>
      <Txt variant="heading" accessibilityRole="header">
        What to practice
      </Txt>
      <Txt color={c.secondary}>{tip.reason}</Txt>
      <Tap
        style={styles.between}
        onPress={() => setOpen(true)}
        accessibilityHint="Open the practice drill"
      >
        <Txt variant="strong" color={c.gold} style={{ flex: 1 }}>
          {tip.drill.name} · {tip.drill.minutes} min
        </Txt>
        <ChevronRight size={18} color={c.gold} />
      </Tap>
      {open && <DrillSheet opened={tip.drill} close={() => setOpen(false)} />}
    </View>
  );
}
