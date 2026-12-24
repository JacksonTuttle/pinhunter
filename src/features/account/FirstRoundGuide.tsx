import { useState } from 'react';
import { View } from 'react-native';
import { Button, Tap, Txt, styles } from '@/ui/components';
import { Sheet } from '@/ui/Sheet';
import { ChevronRight } from '@/ui/icons';
import { colors as c } from '@/ui/theme';

const steps = [
  [
    'Plan a shot',
    'Open Scout or start a round. Tap a landing spot to see how far to hit and how much will be left to the green. Add your carries in My bag for club suggestions.',
  ],
  [
    'Check the green',
    'Tap the yardages for front, center and back. After a shot, tap the flag to aim at the green. Distances use the mapped center unless you move the pin.',
  ],
  [
    'Measure a shot',
    'On the course, allow precise location. Start tracking at the ball, then walk to it and save the distance. GPS measures total distance, including roll.',
  ],
  [
    'Keep score',
    'Tap Score and choose strokes and putts. Penalties are included in your total. Check any estimated misses, then move on. You can return to a hole to correct it.',
  ],
] as const;

export function FirstRoundGuide({ onOpenChange }: { onOpenChange?: (open: boolean) => void }) {
  const [page, set] = useState<number>();
  const step = page === undefined ? undefined : steps[page];
  function go(next?: number) {
    set(next);
    onOpenChange?.(next !== undefined);
  }
  return (
    <>
      <Tap
        style={[styles.row, { alignSelf: 'flex-start' }]}
        onPress={() => go(0)}
        accessibilityHint="Four quick tips. Does not start a round."
      >
        <Txt variant="strong" color={c.lightGold}>
          First round guide
        </Txt>
        <ChevronRight color={c.gold} size={17} />
      </Tap>
      {step && page !== undefined && (
        <Sheet title="First round guide" close={() => go()}>
          <View style={styles.group} accessibilityLiveRegion="polite">
            <Txt variant="caption" color={c.gold}>
              Step {page + 1} of {steps.length}
            </Txt>
            <Txt variant="heading" accessibilityRole="header">
              {step[0]}
            </Txt>
            <Txt>{step[1]}</Txt>
          </View>
          <Button
            label={page === steps.length - 1 ? 'Done' : 'Next tip'}
            onPress={() => go(page === steps.length - 1 ? undefined : page + 1)}
          />
          {page > 0 && <Button secondary label="Previous tip" onPress={() => go(page - 1)} />}
        </Sheet>
      )}
    </>
  );
}
