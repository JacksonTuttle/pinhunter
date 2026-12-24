import { useState } from 'react';
import { Sheet } from '@/ui/Sheet';
import { ChevronRight } from '@/ui/icons';
import { View } from 'react-native';
import Svg, { Line, Circle } from 'react-native-svg';
import { Tap, Txt, styles } from '@/ui/components';
import { colors as c, space } from '@/ui/theme';
import { pattern, minimumShots, distanceDistribution } from '../play/clubHistory';

export function ClubHistoryRows({
  samples,
  clubs,
}: {
  samples: Map<string, number[]>;
  clubs: Map<string, { total: number; count: number }>;
}) {
  const [selected, select] = useState('');
  const current = pattern(samples, selected);
  const bins = distanceDistribution(samples, selected);
  const peak = Math.max(1, ...bins.map((b) => b.count));
  const rows = Array.from(clubs, ([name, counts]) => ({
    name,
    ...counts,
    p: pattern(samples, name),
  }));
  const ranked = rows.filter((r) => r.p);
  // A common scale keeps the distances comparable, even with one club.
  const limit = Math.ceil(Math.max(1, ...ranked.map((r) => r.p!.high)) / 25) * 25;
  const x = (yd: number) => (yd / limit) * 96 + 2 + '%';
  return (
    <View style={styles.group}>
      <Txt variant="heading">GPS distances</Txt>
      <Txt color={c.secondary}>
        Total distance includes roll.{' '}
        {ranked.length
          ? 'The dot shows your typical distance. The line covers the middle half of your shots.'
          : 'Track five usable shots with a club to see its typical distance.'}
      </Txt>
      {ranked.length > 0 && (
        <View
          style={styles.between}
          accessible
          accessibilityLabel={'Shared scale from zero to ' + limit + ' yards'}
        >
          {[0, 0.5, 1].map((t) => (
            <Txt key={t} variant="caption" color={c.secondary}>
              {Math.round(t * limit)} yd
            </Txt>
          ))}
        </View>
      )}
      {rows
        .sort((a, b) => (b.p?.typical ?? 0) - (a.p?.typical ?? 0))
        .map(({ name, p, total, count }) => {
          const usable = samples.get(name.trim().toLowerCase())?.length ?? 0;
          return (
            <View key={name} style={{ gap: space.xs }}>
              {p ? (
                <Tap
                  accessibilityLabel={
                    name + ', typical ' + p.typical + ' yards. View shot distances'
                  }
                  haptic
                  style={styles.between}
                  onPress={() => select(name)}
                >
                  <Txt variant="strong" style={{ flex: 1 }}>
                    {name}
                  </Txt>
                  <Txt variant="strong" style={{ flexShrink: 1 }} color={c.lightGold}>
                    Typical {p.typical} yd
                  </Txt>
                  <ChevronRight color={c.secondary} size={18} />
                </Tap>
              ) : (
                <Txt variant="strong">{name}</Txt>
              )}
              {p && (
                <>
                  <Svg width="100%" height={20} aria-hidden>
                    <Line x1="2%" x2="98%" y1={10} y2={10} stroke={c.stroke} strokeWidth={2} />
                    <Line
                      x1={x(p.low)}
                      x2={x(p.high)}
                      y1={10}
                      y2={10}
                      stroke={c.mint}
                      strokeWidth={6}
                      strokeLinecap="round"
                    />
                    <Circle
                      cx={x(p.typical)}
                      cy={10}
                      r={6}
                      fill={c.gold}
                      stroke={c.navy}
                      strokeWidth={2}
                    />
                  </Svg>
                  <Txt variant="caption" color={c.mint}>
                    Middle half {p.low}–{p.high} yd · {p.count} usable shots
                  </Txt>
                </>
              )}
              <Txt variant="caption" color={c.secondary}>
                Average {Math.round(total / count)} yd · {count} {count === 1 ? 'shot' : 'shots'}
              </Txt>
              {!p && !/putter/i.test(name) && (
                <Txt variant="caption" color={c.secondary}>
                  {usable} of {minimumShots} usable shots
                </Txt>
              )}
            </View>
          );
        })}
      <Txt variant="caption" color={c.secondary}>
        The average uses every measured shot. Typical distance is the median of at least five shots,
        excluding putts, recoveries, water and high GPS uncertainty.
      </Txt>
      {current && (
        <Sheet title={current.name + ' distances'} close={() => select('')}>
          <Txt variant="heading">Typical {current.typical} yd</Txt>
          <Txt color={c.secondary}>
            {current.count} usable GPS shots, including roll. Each bar counts shots in a distance
            range.
          </Txt>
          {bins.map((b) => (
            <View
              key={b.low}
              style={{ gap: space.xs }}
              accessible
              accessibilityLabel={
                b.low +
                ' to ' +
                b.high +
                ' yards, ' +
                b.count +
                (b.count === 1 ? ' shot' : ' shots')
              }
            >
              <View style={styles.between}>
                <Txt>
                  {b.low}–{b.high} yd
                </Txt>
                <Txt variant="strong">{b.count}</Txt>
              </View>
              <View style={{ backgroundColor: c.slate, height: 8 }}>
                <View
                  style={{
                    height: 8,
                    width: `${(b.count / peak) * 100}%`,
                    backgroundColor:
                      current.typical >= b.low && current.typical <= b.high ? c.gold : c.mint,
                  }}
                />
              </View>
            </View>
          ))}
          <Txt variant="caption" color={c.secondary}>
            Carry distances in your bag stay unchanged.
          </Txt>
        </Sheet>
      )}
    </View>
  );
}
