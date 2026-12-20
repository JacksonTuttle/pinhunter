import { router } from 'expo-router';
import { View, useWindowDimensions } from 'react-native';
import { Tap, Txt, styles } from '@/ui/components';
import { ChevronRight } from '@/ui/icons';
import { CoursePortrait } from '../terrain/OverheadPhoto';
import { mapHoles } from '../terrain/land';
import { colors as c } from '@/ui/theme';
import { type Round, courseFor, courseIndex, roundLabel, dateLabel, totals, isDemo } from './golf';

export function RoundList({ rounds }: { rounds: Round[] }) {
  const { width, fontScale } = useWindowDimensions();
  const compact = width < 360 || fontScale > 1.15;
  return (
    <View>
      {rounds.map((r, i) => {
        const label = isDemo(r) ? 'Demo' : r.practice ? 'Practice' : 'Your round';
        const course = courseFor(r.card);
        const { strokes } = totals(r);
        return (
          <Tap
            key={r.id}
            onPress={() => router.push({ pathname: '/scorecard', params: { id: r.id } })}
            accessibilityLabel={
              course.name +
              ', ' +
              dateLabel(r.date) +
              ', ' +
              roundLabel(r) +
              ', ' +
              strokes +
              ' strokes, ' +
              label
            }
            style={[styles.row, { gap: compact ? 7 : 12 }]}
          >
            <View
              style={{ width: compact ? 52 : 74, height: 43, overflow: 'hidden', borderRadius: 5 }}
            >
              <CoursePortrait
                thumbnail
                hole={mapHoles(r.card)[courseIndex(r, (i * 7 + 1) % r.scores.length)]!}
              />
            </View>
            <View
              style={[
                styles.row,
                {
                  flex: 1,
                  paddingVertical: 11,
                  borderTopWidth: i ? 1 : 0,
                  borderTopColor: c.stroke,
                },
              ]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="subheading" style={{ fontSize: 18 }}>
                  {course.name}
                </Txt>
                <Txt variant="caption" style={{ fontSize: 12 }} color={c.secondary}>
                  {dateLabel(r.date)} · {roundLabel(r)}
                  {label === 'Your round' ? '' : ' · ' + label}
                </Txt>
              </View>
              <Txt variant="number" style={{ fontSize: 21 }}>
                {strokes}
              </Txt>
              <ChevronRight size={16} color={c.secondary} />
            </View>
          </Tap>
        );
      })}
    </View>
  );
}
