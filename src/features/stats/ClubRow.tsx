import { View } from 'react-native';
import { Txt, styles } from '@/ui/components';
import { colors as c } from '@/ui/theme';
import type { Club } from '@/features/play/bag';

export function ClubRow({ name, yards }: Club) {
  if (yards === null)
    return (
      <View style={styles.between} accessible>
        <Txt variant="caption" style={{ flex: 1 }}>
          {name}
        </Txt>
        <Txt color={c.secondary}>—</Txt>
      </View>
    );
  return (
    <View style={styles.row} accessible>
      <Txt variant="caption" style={{ width: '31%' }}>
        {name}
      </Txt>
      <View style={{ flex: 1, height: 6, borderRadius: 4, backgroundColor: c.stroke }}>
        <View
          style={{
            width: `${Math.min(100, (yards / 300) * 100)}%`,
            height: 6,
            borderRadius: 4,
            backgroundColor: c.gold,
          }}
        />
      </View>
      <Txt variant="strong" style={{ minWidth: 64, textAlign: 'right' }}>
        {yards} yd
      </Txt>
    </View>
  );
}
