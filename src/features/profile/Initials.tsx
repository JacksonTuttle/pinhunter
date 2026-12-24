import { View } from 'react-native';
import { Txt } from '@/ui/components';
import { colors as c } from '@/ui/theme';

export function Initials({ name, size = 44 }: { name: string; size?: number }) {
  const parts = name.trim().split(/\s+/);
  const letters = [parts[0], parts.length > 1 ? parts.at(-1) : undefined]
    .map((p) => Array.from(p ?? '')[0])
    .join('')
    .toUpperCase();
  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: c.elevated,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Txt variant="strong" maxFontSizeMultiplier={1.15} color={c.gold}>
        {letters}
      </Txt>
    </View>
  );
}
