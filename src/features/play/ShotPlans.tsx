import { View } from 'react-native';
import { useGame } from '@/services/GameProvider';
import { useLocalRecords } from '@/services/useLocalRecords';
import { Txt, Tap, styles } from '@/ui/components';
import { colors as c } from '@/ui/theme';
import { dispersion, journal } from '../training/journal';
import { planShots, type StrategyInput } from './strategy';
import { carryDifference } from './bag';
import { defaultAdjustment } from './playsLike';
import { useCourseWind } from './PlayingConditions';
import type { Point } from './geometry';

export function ShotPlans({
  setup,
  aim,
  demo,
}: {
  setup: StrategyInput;
  aim: (point: Point) => void;
  demo: boolean;
}) {
  const { data, virtual } = useGame();
  const { data: practice } = useLocalRecords(journal);
  const wind = useCourseWind();
  const plans = planShots(
    setup,
    virtual ? 'Off' : (data.adjustmentMode ?? defaultAdjustment),
    wind,
  );
  if (!plans.length) return null;
  return (
    <View style={{ gap: 12 }}>
      <Txt variant="heading">Compare shots</Txt>
      <Txt variant="caption" color={c.secondary}>
        Select a line to aim. {demo ? 'Demo carries. ' : ''}Yardages and mapped hazards are
        estimates. Check the landing area.
      </Txt>
      {plans.map((plan) => {
        const { club, crossings, adjustment } = plan;
        const sample = demo
          ? undefined
          : practice?.sessions.find(
              (s) => s.kind === 'Carry' && s.club === club?.name && s.shots.length >= 5,
            );
        const group = sample?.kind === 'Carry' ? dispersion(sample.shots) : null;
        return (
          <Tap
            key={plan.name}
            style={{
              gap: 5,
              paddingVertical: 8,
              borderBottomWidth: 1,
              borderBottomColor: c.stroke,
            }}
            accessibilityLabel={'Aim · ' + plan.name + ' · ' + plan.shot + ' yards'}
            onPress={() => aim(plan.point)}
          >
            <View style={styles.between}>
              <Txt variant="strong" color={c.lightGold}>
                {plan.name}
              </Txt>
              <Txt variant="strong">
                {plan.shot} yd · {plan.left} left
              </Txt>
            </View>
            {adjustment && (
              <Txt variant="caption" color={c.secondary}>
                Plays like ≈{plan.carry} yd ·{' '}
                {adjustment.headwind === undefined ? 'Slope only' : 'Slope + forecast wind'}
              </Txt>
            )}
            {club && (
              <Txt>
                {club.name} · {carryDifference(club.yards, plan.carry)}
              </Txt>
            )}
            {group && (
              <Txt variant="caption" color={c.mint}>
                Indoor median · {group.carry} yd ·{' '}
                {group.offline === 0
                  ? 'on line'
                  : Math.abs(group.offline) + (group.offline > 0 ? ' yd right' : ' yd left')}{' '}
                · {group.count} shots
              </Txt>
            )}
            {crossings.map((h, i) => (
              <Txt key={i} variant="caption" color={h.atTarget ? c.danger : c.secondary}>
                {h.kind} · {h.atTarget ? 'At target · ' : ''}
                {h.reach} yd to reach{h.clear !== null ? ' · ' + h.clear + ' to clear' : ''}
              </Txt>
            ))}
          </Tap>
        );
      })}
    </View>
  );
}
