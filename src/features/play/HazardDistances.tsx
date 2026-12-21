import { useMemo } from 'react';
import { View } from 'react-native';
import { Txt, styles } from '@/ui/components';
import { colors as c, space } from '@/ui/theme';
import type { Ground, MappedHole } from '../terrain/land';
import { hazards } from './hazards';

export function HazardDistances({
  hole,
  from,
  to,
}: {
  hole: MappedHole;
  from: Ground;
  to: Ground;
}) {
  const rows = useMemo(() => hazards(hole, from, to), [hole, from, to]);
  return (
    <View style={{ gap: space.sm }}>
      <View style={styles.line} />
      <Txt variant="strong">
        On this line ·{' '}
        {to === hole.pin ? (hole.mappedCenter ? 'to your flag' : 'to center') : 'to target'}
      </Txt>
      {rows.length === 0 ? (
        <Txt color={c.secondary}>No mapped crossing found on this line.</Txt>
      ) : (
        <>
          <View style={styles.row}>
            {['Hazard', 'Reach', 'Carry past'].map((label, i) => (
              <Txt
                key={label}
                color={c.secondary}
                variant="caption"
                style={{ flex: i ? 1 : 1.15, textAlign: i ? 'right' : 'left' }}
              >
                {label}
              </Txt>
            ))}
          </View>
          {rows.map(({ kind, reach, clear, atTarget }, i) => (
            <View
              key={i}
              accessible
              accessibilityLabel={
                kind +
                ', reach ' +
                reach +
                ' yards, ' +
                (clear === null ? 'far edge unknown' : 'far edge ' + clear + ' yards') +
                (atTarget ? ', target inside' : '')
              }
              style={styles.row}
            >
              <View style={{ flex: 1.15 }}>
                <Txt>{kind}</Txt>
                {atTarget && (
                  <Txt variant="caption" color={c.lightGold}>
                    Target inside
                  </Txt>
                )}
              </View>
              <Txt style={{ flex: 1, textAlign: 'right' }}>{reach} yd</Txt>
              <Txt variant="strong" color={c.lightGold} style={{ flex: 1, textAlign: 'right' }}>
                {clear === null ? '—' : clear + ' yd'}
              </Txt>
            </View>
          ))}
        </>
      )}
      <Txt variant="caption" color={c.secondary}>
        Estimated map edges only. Check the course and allow extra carry.
      </Txt>
    </View>
  );
}
