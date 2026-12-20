import { View } from 'react-native';
import { Tap, Txt, styles } from '@/ui/components';
import { Circle, CircleCheck } from '@/ui/icons';
import { colors as c } from '@/ui/theme';

export function PracticeToggle({
  practice,
  change,
}: {
  practice: boolean;
  change: (value: boolean) => void;
}) {
  const Icon = practice ? CircleCheck : Circle;
  return (
    <Tap
      haptic
      accessibilityRole="checkbox"
      accessibilityState={{ checked: practice }}
      accessibilityLabel="Practice round"
      accessibilityHint="Practice scores stay out of your stats, caddie and training suggestions."
      onPress={() => change(!practice)}
      style={[styles.row, { gap: 12, paddingVertical: 4 }]}
    >
      <Icon size={23} color={practice ? c.gold : c.secondary} />
      <View style={{ flex: 1, gap: 3 }}>
        <Txt variant="strong">Practice round</Txt>
        <Txt variant="caption" color={c.secondary}>
          {practice
            ? 'In Practice history only. Uncheck to count this round.'
            : 'Check to keep this round out of your stats.'}
        </Txt>
      </View>
    </Tap>
  );
}
