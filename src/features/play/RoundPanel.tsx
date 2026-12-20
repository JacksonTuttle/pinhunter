import { useMemo, useState } from 'react';
import {
  LayoutAnimation,
  PanResponder,
  Platform,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Button, Tap, Txt, styles } from '@/ui/components';
import { ChevronDown, ChevronUp, PencilLine, ChevronRight } from '@/ui/icons';
import { colors as c } from '@/ui/theme';
import { useReducedMotion } from '@/ui/useReducedMotion';

import { type Card } from './yardages';
import { TeeDistances } from './YardageGuide';

interface Props {
  recap?: {
    last: string;
    total: string;
    edit: () => void;
    card: () => void;
  };
  club: string;
  shot: number;
  left: number;
  inspectPin: () => void;
  card: Card | undefined;
  index: number;
  select: () => void;
  score: () => void;
  track: () => void;
}
export function RoundPanel({
  recap,
  club,
  shot,
  left,
  inspectPin,
  card,
  index,
  select,
  score,
  track,
}: Props) {
  const { bottom } = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const reduce = useReducedMotion();
  const small = width < 390 || fontScale > 1.12;
  const [level, setLevel] = useState(1);
  const change = useMemo(
    () => (next: number) => {
      if (Platform.OS === 'ios' && !reduce)
        LayoutAnimation.configureNext({ ...LayoutAnimation.Presets.easeInEaseOut, duration: 185 });
      setLevel(Math.min(2, Math.max(0, next)));
    },
    [reduce],
  );
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 7,
        onPanResponderRelease: (_, g) => {
          if (Math.abs(g.dy) > 12) change(level + (g.dy < 0 ? 1 : -1));
        },
      }),
    [change, level],
  );
  const summary = level > 0 ? recap : undefined;
  const Arrow = level === 2 ? ChevronDown : ChevronUp;
  return (
    <LinearGradient
      colors={['#112332', '#08131D']}
      style={[s.panel, { paddingBottom: Math.max(bottom, 14), paddingHorizontal: small ? 14 : 22 }]}
    >
      <View {...pan.panHandlers} style={[styles.row, { touchAction: 'none' }]}>
        {summary && (
          <Tap
            style={[styles.row, { flex: 1, gap: 5 }]}
            accessibilityLabel={'Correct ' + summary.last}
            onPress={summary.edit}
          >
            <PencilLine size={15} color={c.gold} />
            <Txt
              variant="caption"
              maxFontSizeMultiplier={1.22}
              style={{ flexShrink: 1, fontSize: small ? 12 : 13 }}
            >
              {summary.last}
            </Txt>
          </Tap>
        )}
        <View style={summary ? { width: 56 } : { flex: 1 }}>
          <Tap
            accessibilityLabel={level ? 'Collapse controls' : 'Show controls'}
            accessibilityValue={
              !level
                ? { text: `${club}, demo shot ${shot} yards, ${left} yards left to pin` }
                : undefined
            }
            accessibilityState={{ expanded: !!level }}
            onPress={() => change(level ? 0 : 1)}
            style={[
              s.grip,
              summary && { paddingTop: 0, justifyContent: 'center' },
              !level && { gap: 3 },
            ]}
          >
            <View style={{ height: 4, width: 42, backgroundColor: '#617385', borderRadius: 4 }} />
            {!level && (
              <>
                <Txt
                  variant="caption"
                  numberOfLines={1}
                  color={c.secondary}
                  maxFontSizeMultiplier={1.15}
                  style={{ fontSize: 11 }}
                >
                  Demo · {club}
                </Txt>
                <Txt
                  variant="caption"
                  maxFontSizeMultiplier={1.2}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {shot} yd · {left} yd left
                </Txt>
              </>
            )}
          </Tap>
        </View>
        {summary && (
          <Tap
            style={[styles.row, { flex: 1, gap: 3, justifyContent: 'flex-end' }]}
            accessibilityLabel={'Round scorecard, ' + summary.total}
            onPress={summary.card}
          >
            <Txt
              variant="caption"
              maxFontSizeMultiplier={1.22}
              style={{ flexShrink: 1, fontSize: small ? 12 : 13 }}
              color={c.lightGold}
            >
              {summary.total}
            </Txt>
            <ChevronRight size={14} color={c.gold} />
          </Tap>
        )}
        {!level && (
          <View style={{ minWidth: 96, marginTop: 8 }}>
            <Button label="Score" onPress={score} />
          </View>
        )}
      </View>
      {level > 0 && (
        <>
          <View style={[styles.row, { gap: small ? 5 : 9 }]}>
            <Tap accessibilityLabel="Select club" style={[styles.row, s.club]} onPress={select}>
              {!small && (
                <Svg width={21} height={22} viewBox="0 0 24 24" aria-hidden>
                  <Path
                    d="M8 16C1 16 0 10 6 7Q11 4 20 5Q22 15 10 16ZM9 16L10 22"
                    stroke={c.secondary}
                    strokeWidth={2}
                    fill="none"
                  />
                </Svg>
              )}
              <Txt
                maxFontSizeMultiplier={1.28}
                variant="strong"
                numberOfLines={2}
                style={{ flexShrink: 1, fontSize: small ? 13 : 15 }}
              >
                {club}
              </Txt>
              <ChevronDown size={16} color={c.secondary} />
            </Tap>
            <View style={s.divider} />
            <Tap
              accessibilityLabel="Shot and tee yardages"
              accessibilityValue={{ text: 'Demo shot, ' + shot + ' yards to target' }}
              accessibilityState={{ expanded: level === 2 }}
              style={[styles.row, { flex: 1, gap: 2, justifyContent: 'center' }]}
              onPress={() => change(level === 2 ? 1 : 2)}
            >
              <View style={{ alignItems: 'center', flexShrink: 1 }}>
                <Txt
                  variant="caption"
                  color={c.secondary}
                  maxFontSizeMultiplier={1.2}
                  style={{ fontSize: 11 }}
                >
                  To target
                </Txt>
                <Txt
                  variant="number"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  maxFontSizeMultiplier={1.2}
                  style={{ fontSize: small ? 19 : 23 }}
                >
                  {shot} yd
                </Txt>
              </View>
              <Arrow color={c.secondary} size={15} />
            </Tap>
            <View style={s.divider} />
            <Tap
              accessibilityLabel="Pin yardages"
              accessibilityValue={{ text: 'Demo, ' + left + ' yards left to pin' }}
              onPress={inspectPin}
              style={{ flex: 0.84, alignItems: 'center', justifyContent: 'center' }}
            >
              <Txt
                variant="caption"
                maxFontSizeMultiplier={1.2}
                color={c.secondary}
                style={{ fontSize: 11 }}
              >
                Left to pin
              </Txt>
              <Txt
                variant="number"
                maxFontSizeMultiplier={1.2}
                numberOfLines={1}
                adjustsFontSizeToFit
                color={c.lightGold}
                style={{ fontSize: small ? 19 : 23 }}
              >
                {left} yd
              </Txt>
            </Tap>
          </View>
          {level === 2 && (
            <View style={{ paddingTop: 9, gap: 6 }}>
              <Txt variant="caption" style={{ textAlign: 'center' }} color={c.secondary}>
                {card
                  ? `Hole ${index + 1} · Tee yardages${index === 10 && card.short11 ? ' · Short' : ''}`
                  : 'Original demo · No measured distances'}
              </Txt>
              {card && <TeeDistances card={card} index={index} />}
            </View>
          )}
          <View style={[styles.row, { marginTop: 13, gap: 12 }]}>
            <View style={{ flex: 1 }}>
              <Button secondary label="Track shot" onPress={track} />
            </View>
            <View style={{ flex: 1 }}>
              <Button label="Score" onPress={score} />
            </View>
          </View>
        </>
      )}
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  panel: {
    marginTop: -4,
    borderTopRightRadius: 18,
    borderTopLeftRadius: 18,
    borderTopWidth: 1,
    borderColor: '#536675',
  },
  grip: { alignItems: 'center', paddingTop: 12, gap: 9 },
  divider: { width: 1, height: 32, backgroundColor: c.stroke },
  club: {
    flex: 1.1,
    borderRadius: 8,
    backgroundColor: c.elevated,
    paddingHorizontal: 10,
    justifyContent: 'center',
    paddingVertical: 5,
  },
});
