import { View } from 'react-native';
import { Txt, styles } from '@/ui/components';
import { colors as c, space } from '@/ui/theme';
import type { Club } from '@/features/play/bag';

export function ClubDistances({ clubs }: { clubs: readonly Club[] }) {
  const longest = Math.max(1, ...clubs.map((club) => club.yards ?? 0));
  return (
    <View style={{ gap: space.lg }}>
      {clubs.map((club) => (
        <ClubRow key={club.name} {...club} longest={longest} />
      ))}
    </View>
  );
}

function ClubRow({ name, yards, longest }: Club & { longest: number }) {
  if (yards === null)
    return (
      <View style={styles.between} accessible accessibilityLabel={name + ', carry not set'}>
        <Txt variant="caption" style={{ flex: 1 }}>
          {name}
        </Txt>
        <Txt color={c.secondary}>—</Txt>
      </View>
    );
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={name + ', estimated carry ' + yards + ' yards'}
    >
      <Txt variant="caption" style={{ width: '31%' }}>
        {name}
      </Txt>
      <View style={{ flex: 1, height: 6, borderRadius: 4, backgroundColor: c.stroke }}>
        <View
          style={{
            width: `${(yards / longest) * 100}%`,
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
