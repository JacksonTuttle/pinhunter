import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Tap, Txt } from '@/ui/components';
import { colors as c, space } from '@/ui/theme';
import { ConditionsSheet, useCourseWind } from '../play/PlayingConditions';
import { windArrowDegrees } from '../play/playsLike';

export function WindIndicator({ yaw, onOpen }: { yaw: number; onOpen?: () => void }) {
  const weather = useCourseWind();
  const [open, show] = useState(false);
  if (!weather && !open) return null;
  return (
    <>
      {weather && (
        <Tap
          style={s.dial}
          accessibilityLabel="Wind forecast"
          accessibilityValue={{
            text: weather.mph ? weather.mph + ' miles per hour from ' + weather.direction : 'Calm',
          }}
          accessibilityHint="Opens the hourly course forecast and plays like settings"
          onPress={() => {
            onOpen?.();
            show(true);
          }}
        >
          {weather.mph > 0 ? (
            <View
              pointerEvents="none"
              style={{ transform: [{ rotate: windArrowDegrees(weather.from, yaw) + 'deg' }] }}
            >
              <Svg width={34} height={34} viewBox="0 0 34 34" aria-hidden>
                <Path d="M17 2 27 21 17 16 7 21Z" fill={c.lightGold} />
                <Path
                  d="M17 20v11 M12 22v5 M22 22v5"
                  stroke={c.lightGold}
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
              </Svg>
            </View>
          ) : (
            <Txt variant="caption" color={c.lightGold} maxFontSizeMultiplier={1.2}>
              Calm
            </Txt>
          )}
          <Txt variant="strong" maxFontSizeMultiplier={1.2}>
            {weather.mph}
            <Txt variant="caption" style={s.unit}>
              {' '}
              mph
            </Txt>
          </Txt>
        </Tap>
      )}
      {open && <ConditionsSheet close={() => show(false)} />}
    </>
  );
}

const s = StyleSheet.create({
  dial: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 56,
    minHeight: 68,
    padding: space.xs,
    borderRadius: 26,
    backgroundColor: '#061621ED',
    borderColor: '#FAFFFC70',
    borderWidth: 1,
  },
  unit: { fontSize: 11 },
});
