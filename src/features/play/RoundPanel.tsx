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
import { Button, Tap, Txt, styles } from '@/ui/components';
import { ChevronDown, ChevronUp, PencilLine, ChevronRight } from '@/ui/icons';
import { colors as c, space } from '@/ui/theme';
import { useReducedMotion } from '@/ui/useReducedMotion';

import { panelLayout } from './geometry';
import { PlaysLikeRow } from './PlayingConditions';
import type { PlayingDistance } from './playsLike';
import type { GreenYards } from './greenDistance';
import { type Card } from './yardages';
import { carryDifference, type Club, type CarryClub } from './bag';
import { TeeDistances } from './YardageGuide';

// Use familiar wedge markings in the narrow selector. The sheet reads the full name.
function compactName(name: string) {
  return name.replace(/^(Pitching|Gap|Sand|Lob) wedge$/, (_, kind: string) => kind[0] + 'W');
}

interface Props {
  recap?: {
    last: string;
    edit: () => void;
    card: () => void;
  };
  club: Club;
  demoBag: boolean;
  match?: CarryClub;
  estimate: PlayingDistance | null;
  shot: number;
  left: number;
  green: GreenYards;
  inspectPin: () => void;
  card: Card | undefined;
  index: number;
  select: () => void;
  score: () => void;
  track?: () => void;
}
export function RoundPanel({
  recap,
  club,
  demoBag,
  match,
  estimate,
  shot,
  left,
  green,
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
  const carry =
    club.yards === null
      ? match
        ? 'Try ' + compactName(match.name)
        : 'Manual aim'
      : (demoBag ? 'Demo ' : 'Carry ') + club.yards + '\u00a0yd';
  const clubValue = match
    ? (club.name !== match.name ? `Selected ${club.name}. ` : '') +
      `Closest ${demoBag ? 'demo' : 'saved'} carry, ${match.name}, ${match.yards} yards, ${carryDifference(match.yards, estimate?.adjusted ?? shot)}`
    : `${club.name}, ${carry}`;
  const toCenter = !left;
  const destination = green.flag !== undefined ? 'flag' : 'center';
  const summaryYards = toCenter
    ? (green.flag ?? green.center) + ' yd to ' + destination
    : shot + ' yd · ' + left + ' yd left';
  const [level, setLevel] = useState(1);
  const change = useMemo(
    () => (next: number) => {
      if (next < 0 || next > 2) return;
      if (Platform.OS === 'ios' && !reduce)
        LayoutAnimation.configureNext({ ...LayoutAnimation.Presets.easeInEaseOut, duration: 185 });
      setLevel(next);
    },
    [reduce],
  );
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          g.numberActiveTouches === 1 && Math.abs(g.dy) > Math.max(7, Math.abs(g.dx)),
        onPanResponderRelease: (_, g) => {
          if (Math.abs(g.dy) > Math.max(12, Math.abs(g.dx))) change(level + (g.dy < 0 ? 1 : -1));
        },
      }),
    [change, level],
  );
  const summary = level > 0 ? recap : undefined;
  const Arrow = level === 2 ? ChevronDown : ChevronUp;
  return (
    <LinearGradient
      colors={['#112332', '#08131D']}
      style={[
        s.panel,
        { paddingBottom: Math.max(bottom, panelLayout.bottom), paddingHorizontal: small ? 14 : 22 },
      ]}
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
              !level ? { text: `${clubValue}, planned ${summaryYards}` } : undefined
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
                  color={c.secondary}
                  maxFontSizeMultiplier={1.15}
                  style={{ fontSize: 11, textAlign: 'center', maxWidth: '100%' }}
                >
                  {demoBag ? 'Demo' : 'My bag'} · {club.name}
                </Txt>
                <Txt
                  variant="caption"
                  maxFontSizeMultiplier={1.2}
                  style={{ textAlign: 'center', maxWidth: '100%' }}
                >
                  {summaryYards}
                </Txt>
              </>
            )}
          </Tap>
        </View>
        {summary && (
          <Tap
            style={[styles.row, { flex: 1, gap: 3, justifyContent: 'flex-end' }]}
            accessibilityLabel="Round scorecard"
            onPress={summary.card}
          >
            <Txt
              variant="caption"
              maxFontSizeMultiplier={1.22}
              style={{ flexShrink: 1, fontSize: small ? 12 : 13 }}
              color={c.lightGold}
            >
              Scorecard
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
          <View style={[styles.row, { gap: small ? 5 : 9, minHeight: panelLayout.club }]}>
            <Tap
              accessibilityLabel="Select club"
              accessibilityValue={{ text: clubValue }}
              style={[styles.row, s.club]}
              onPress={select}
            >
              <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
                <Txt
                  maxFontSizeMultiplier={1.28}
                  variant="strong"
                  style={{ fontSize: small ? 13 : 15, textAlign: 'center', maxWidth: '100%' }}
                >
                  {compactName(club.name)}
                </Txt>
                <Txt
                  variant="caption"
                  color={c.secondary}
                  maxFontSizeMultiplier={1.2}
                  style={{ fontSize: small ? 11 : 12, textAlign: 'center', maxWidth: '100%' }}
                >
                  {carry}
                </Txt>
              </View>
              <ChevronDown size={16} color={c.secondary} />
            </Tap>
            <View style={s.divider} />
            {toCenter ? (
              <>
                <Tap
                  accessibilityLabel="Pin yardages"
                  accessibilityValue={{
                    text:
                      'Estimated yards to ' +
                      destination +
                      ', ' +
                      (green.flag ?? green.center) +
                      (green.front === undefined
                        ? ''
                        : ', front ' + green.front + ', back ' + green.back),
                  }}
                  style={{ flex: 1.7, alignItems: 'center', justifyContent: 'center' }}
                  onPress={inspectPin}
                >
                  <Txt variant="caption" color={c.secondary}>
                    {green.flag !== undefined ? 'My flag' : 'Green center'}
                  </Txt>
                  <Txt variant="number" color={c.lightGold} maxFontSizeMultiplier={1.3}>
                    {green.flag ?? green.center} yd
                  </Txt>
                  {green.front !== undefined && green.back !== undefined && (
                    <View
                      style={{
                        flexDirection: 'row',
                        flexWrap: 'wrap',
                        justifyContent: 'center',
                        columnGap: space.sm,
                      }}
                    >
                      <Txt variant="caption" color={c.secondary}>
                        Front {green.front}
                      </Txt>
                      <Txt variant="caption" color={c.secondary}>
                        Back {green.back}
                      </Txt>
                    </View>
                  )}
                </Tap>
                <Tap
                  accessibilityLabel="Tee yardages"
                  accessibilityState={{ expanded: level === 2 }}
                  style={{ alignItems: 'center', justifyContent: 'center' }}
                  onPress={() => change(level === 2 ? 1 : 2)}
                >
                  <Arrow color={c.secondary} size={17} />
                </Tap>
              </>
            ) : (
              <>
                <Tap
                  accessibilityLabel="Shot and tee yardages"
                  accessibilityValue={{ text: 'Planned shot, ' + shot + ' yards to target' }}
                  accessibilityState={{ expanded: level === 2 }}
                  style={[styles.row, { flex: 1, gap: 2, justifyContent: 'center' }]}
                  onPress={() => change(level === 2 ? 1 : 2)}
                >
                  <View style={{ alignItems: 'center', flexShrink: 1 }}>
                    <Txt
                      variant="caption"
                      color={c.secondary}
                      maxFontSizeMultiplier={1.2}
                      style={{ fontSize: 11, textAlign: 'center', maxWidth: '100%' }}
                    >
                      To target
                    </Txt>
                    <Txt
                      variant="number"
                      maxFontSizeMultiplier={1.2}
                      style={{ fontSize: small ? 19 : 23, textAlign: 'center', maxWidth: '100%' }}
                    >
                      {shot} yd
                    </Txt>
                  </View>
                  <Arrow color={c.secondary} size={15} />
                </Tap>
                <View style={s.divider} />
                <Tap
                  accessibilityLabel="Pin yardages"
                  accessibilityValue={{ text: 'Plan, ' + left + ' yards left to ' + destination }}
                  onPress={inspectPin}
                  style={{ flex: 0.84, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Txt
                    variant="caption"
                    maxFontSizeMultiplier={1.2}
                    color={c.secondary}
                    style={{ fontSize: 11, textAlign: 'center', maxWidth: '100%' }}
                  >
                    Left to {destination}
                  </Txt>
                  <Txt
                    variant="number"
                    maxFontSizeMultiplier={1.2}
                    color={c.lightGold}
                    style={{ fontSize: small ? 19 : 23, textAlign: 'center', maxWidth: '100%' }}
                  >
                    {left} yd
                  </Txt>
                </Tap>
              </>
            )}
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
          {card && (
            <PlaysLikeRow estimate={estimate} center={toCenter && green.flag === undefined} />
          )}
          <View style={[styles.row, { marginTop: card ? 0 : 13, gap: 12 }]}>
            {track && (
              <View style={{ flex: 1 }}>
                <Button secondary label="Demo shot" onPress={track} />
              </View>
            )}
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
    marginTop: -panelLayout.overlap,
    borderTopRightRadius: 18,
    borderTopLeftRadius: 18,
    borderTopWidth: 1,
    borderColor: '#536675',
  },
  grip: { minHeight: panelLayout.grip, alignItems: 'center', paddingTop: 12, gap: 9 },
  divider: { width: 1, height: 32, backgroundColor: c.stroke },
  club: {
    flex: 1.22,
    borderRadius: 8,
    backgroundColor: c.elevated,
    paddingHorizontal: 6,
    justifyContent: 'center',
    paddingVertical: 5,
  },
});
