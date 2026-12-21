import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Tap, Txt, styles } from '@/ui/components';
import { ChevronDown, ChevronUp } from '@/ui/icons';
import { colors as c } from '@/ui/theme';
import { GreenSummary } from '../play/GreenNumbers';
import type { GreenYards } from '../play/greenDistance';
import { usePlayingDistance, AdjustmentSummary } from '../play/PlayingConditions';
import { along, type MappedHole, type Ground } from './land';

interface Props {
  hole: MappedHole;
  from?: Ground;
  source: 'Ball' | 'Tee' | 'Golfer';
  yards: GreenYards;
  legs?: { shot: number; left: number };
  children: ReactNode;
}

export function PinDistances({ hole, from, source, yards, legs, children }: Props) {
  const estimate = usePlayingDistance(hole.land, from, hole.pin, yards.flag ?? yards.center);
  const [expanded, setExpanded] = useState(false);
  const Icon = expanded ? ChevronUp : ChevronDown;
  return (
    <>
      <GreenSummary
        yards={yards}
        routeEnd={!!hole.land.preview && !hole.green}
        source={
          source === 'Ball' ? 'From demo ball' : source === 'Tee' ? 'From tee' : 'From Scout golfer'
        }
      />
      <AdjustmentSummary estimate={estimate} />
      <View style={styles.line} />
      <Tap
        style={styles.between}
        accessibilityState={{ expanded }}
        onPress={() => setExpanded(!expanded)}
      >
        <Txt variant="strong" color={c.lightGold}>
          Shot details
        </Txt>
        <Icon size={18} color={c.lightGold} />
      </Tap>
      {expanded && (
        <>
          {legs && (
            <View style={styles.group}>
              <View style={styles.between}>
                <Txt>{source} to target</Txt>
                <Txt variant="strong">≈{legs.shot} yd</Txt>
              </View>
              <View style={styles.between}>
                <Txt>{hole.mappedCenter ? 'Target to flag' : 'Target to center'}</Txt>
                <Txt variant="strong" color={c.lightGold}>
                  ≈{legs.left} yd
                </Txt>
              </View>
            </View>
          )}
          <ElevationProfile hole={hole} />
          {children}
        </>
      )}
    </>
  );
}

function ElevationProfile({ hole }: { hole: MappedHole }) {
  const profile = Array.from({ length: 65 }, (_, i) => hole.land.heightAt(along(hole, i / 64)));
  const feet = Math.round((profile[64]! - profile[0]!) / 0.3048);
  const rise = feet === 0 ? 'Level' : Math.abs(feet) + ' ft ' + (feet > 0 ? 'uphill' : 'downhill');
  const low = Math.min(...profile),
    high = Math.max(...profile);
  const y = (h: number) => 32 - ((h - (high + low) / 2) * 44) / Math.max(6, high - low);
  const line = profile.map((h, i) => (i ? 'L' : 'M') + (6 + i * 4) + ' ' + y(h)).join('');
  return (
    <>
      <View style={styles.line} />
      <View accessible accessibilityLabel={'Estimated elevation from mapped tee to green, ' + rise}>
        <View style={[styles.between, { flexWrap: 'wrap' }]}>
          <Txt variant="caption" color={c.secondary}>
            Tee to green
          </Txt>
          <Txt variant="caption" color={c.mint}>
            Est. {rise}
          </Txt>
        </View>
        <Svg width="100%" height={64} viewBox="0 0 268 64" preserveAspectRatio="none" aria-hidden>
          <Path d={line + 'L262 64H6Z'} fill={c.forest} opacity={0.46} />
          <Path d={line} stroke={c.mint} strokeWidth={2} fill="none" />
          <Circle cx={6} cy={y(profile[0]!)} r={4} fill={c.pearl} />
          <Circle cx={262} cy={y(profile[64]!)} r={4} fill={c.lightGold} />
        </Svg>
        <Txt variant="caption" color={c.secondary}>
          USGS terrain · Height enlarged for clarity
        </Txt>
      </View>
    </>
  );
}
