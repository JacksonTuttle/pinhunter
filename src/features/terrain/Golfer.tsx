import { View } from 'react-native';
import Svg, { Ellipse, G, Path } from 'react-native-svg';
import { Tap, Txt, styles } from '@/ui/components';
import { colors as c } from '@/ui/theme';
import { useGame } from '@/services/GameProvider';
import { defaultLook, polos, tones } from './appearance';

// A screen-facing marker stays readable at every camera distance.
export function Golfer({ size = 72 }: { size?: number }) {
  const { data } = useGame();
  const { tone, polo } = data.appearance ?? defaultLook;
  const skin = tones[tone]!;
  const { color, shade } = polos[polo]!;
  return (
    <Svg width={size} height={size} viewBox="0 0 84 84" aria-hidden>
      <Ellipse cx={47} cy={78} rx={21} ry={3.4} fill="#041B24" opacity={0.48} />
      <G stroke="#112030" strokeWidth={0.85} strokeLinejoin="round" strokeLinecap="round">
        <Path d="M34 72l-1 3-5 2v2h11l1-7M47 72l1 7h9l-.5-2-5-3v-2" fill="#F5F0DE" />
        <Path d="M33 35l-1 18 1 21h6l1-20 2-11 3 13 1.5 18h6L52 54l-2-19Z" fill="#1A2D3E" />
        <Path d="M37 44l-1 28M48 44l2 28" stroke="#394D59" fill="none" />
        <Path d="M27 23l-3 9 4 11 3-1-2-10 3-8M52 23l6 6 5 1-4 5-5-2-5-6" fill={skin} />
        <Path d="M29 40l3 6-3 2-3-6z" fill="#EBEDE4" />
        <Path
          d="M38 11l-1 4-9 3-3 9 6 1 1-4 1 13q8 2 17 0l1-15 3 5 5-4-5-6-9-2-1-4z"
          fill={color}
        />
        <Path d="M32 21l3 13 10-1-9-2 12-1-1 7-14-1zM49 18l4 3-4 6z" fill={shade} stroke="none" />
        <Path d="M34 36h15v3H34z" fill="#122331" />
        <Path d="M37 36v3m8-3v3" stroke={shade} />
        <Path d="M35 8q-2 1 1 4l2 4 6-1 2-4q3-3 0-4z" fill={skin} />
        <Path d="M35 8q1 6 10 5l2-5z" fill="#45352A" />
        <Path d="M34 8q1-7 7-7t6 7zM34 8l-5 1 6 1" fill="#FFFDF5" />
        <Path d="M39 8h5" strokeWidth={1.6} />
        <Path d="M36 15l3 2h6l2-2" stroke={shade} strokeWidth={2} fill="none" />
        <Path d="M31 18q7 12 24 17" strokeWidth={3.7} fill="none" />
        <Path d="M31 18q7 12 24 17" stroke="#BB9D69" strokeWidth={0.9} fill="none" />
        <G transform="rotate(15 58 42)">
          <Path d="M55 32l-1-17-4 1M59 31l1-20 5 1M63 32l2-14 5 1" fill="none" strokeWidth={2.7} />
          <Path
            d="M55 32l-1-17-4 1M59 31l1-20 5 1M63 32l2-14 5 1"
            fill="none"
            stroke="#F8F5E9"
            strokeWidth={1}
          />
          <Path d="M51 28h15l-2 35H52Z" fill="#0C2134" />
          <Path d="M62 37l6 2-2 17-5 3" fill="#23394A" />
          <Path d="M52 31h13M53 59h10" stroke="#DEC18B" strokeWidth={1.4} />
          <Path d="M56 49V37l6 2-6 2" fill="none" stroke="#FFF3CF" strokeWidth={1.4} />
        </G>
      </G>
    </Svg>
  );
}

export function GolferStyle() {
  const { data, update } = useGame();
  const look = data.appearance ?? defaultLook;
  return (
    <View style={styles.group}>
      <View style={styles.row}>
        <Golfer size={84} />
        <View style={{ flex: 1, gap: 6 }}>
          <Txt variant="heading" accessibilityRole="header">
            My golfer
          </Txt>
          <Txt variant="caption" color={c.secondary}>
            Changes apply immediately in play and scouting.
          </Txt>
        </View>
      </View>
      {(['polo', 'tone'] as const).map((key) => (
        <View key={key}>
          <Txt variant="strong">
            {key === 'polo' ? 'Polo · ' + polos[look.polo]!.name : 'Skin tone'}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {(key === 'polo' ? polos.map((p) => p.color) : tones).map((color, i) => (
              <Tap
                key={color}
                haptic={look[key] !== i}
                accessibilityLabel={
                  key === 'polo' ? polos[i]!.name + ' polo' : 'Skin tone ' + (i + 1)
                }
                accessibilityState={{ selected: look[key] === i }}
                style={{ alignItems: 'center', justifyContent: 'center' }}
                onPress={() =>
                  look[key] !== i &&
                  update((d) => ({
                    ...d,
                    appearance: { ...(d.appearance ?? defaultLook), [key]: i },
                  }))
                }
              >
                <View
                  style={{
                    padding: 3,
                    borderRadius: 20,
                    borderWidth: 2,
                    borderColor: look[key] === i ? c.lightGold : 'transparent',
                  }}
                >
                  <View
                    style={{ backgroundColor: color, width: 25, height: 25, borderRadius: 15 }}
                  />
                </View>
              </Tap>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}
