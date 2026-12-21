import { memo } from 'react';
import { View } from 'react-native';
import Svg, { Ellipse, G, Path } from 'react-native-svg';
import { Tap, Txt, styles } from '@/ui/components';
import { colors as c } from '@/ui/theme';
import { useGame } from '@/services/GameProvider';
import {
  clubShape,
  defaultLook,
  golferPlacement,
  polos,
  tones,
  type GolferAnchor,
} from './appearance';

const ink = '#0C1B28';
const white = '#FFFEF5';
const silver = '#B9CCDA';

// A three-quarter view down the line. Only the containing view moves with
// the camera. Keep the same artwork and clothing in the appearance preview.
export const Golfer = memo(function Golfer({ size = 72, club }: { size?: number; club?: string }) {
  const head = clubShape(club);
  const { data } = useGame();
  const { tone, polo } = data.appearance ?? defaultLook;
  const skin = tones[tone]!;
  const { color, shade } = polos[polo]!;
  return (
    <Svg width={size * 0.8} height={size} viewBox="0 0 160 200" aria-hidden>
      <G fill="#031C1A">
        <Path d="M13 177Q35 172 77 179L139 188Q118 196 78 195L51 194Z" opacity={0.29} />
        <Ellipse cx={30} cy={180} rx={21} ry={3.7} opacity={0.54} />
        <Ellipse cx={69} cy={193} rx={24} ry={4} opacity={0.61} />
        <Ellipse cx={150} cy={187} rx={10} ry={2.7} opacity={0.54} />
      </G>
      <G stroke={ink} strokeWidth={1.9} strokeLinejoin="round" strokeLinecap="round">
        {/* Lead shoe and leg */}
        <Path
          d="M13 165L26 164Q29 171 39 173Q44 174 41 180Q29 183 11 180Q9 174 13 165Z"
          fill={white}
        />
        <Path d="M12 169L26 177L41 176L41 179L12 179Z" fill={silver} stroke="none" />
        <Path
          d="M25 87Q17 92 20 111L23 128Q15 145 13 162L11 168Q19 172 29 169L30 162L42 134L49 95Z"
          fill="#1E3549"
        />
        <Path
          d="M24 96L26 129L23 133L27 133Q19 147 15 166L21 164L32 135L34 118Z"
          fill="#43617A"
          stroke="none"
        />
        {/* Near shoe and trouser folds */}
        <Path d="M53 177L67 176L79 184Q91 184 87 192Q73 196 50 192Q49 185 53 177Z" fill={white} />
        <Path d="M52 183L63 188L87 189L86 192L52 191Z" fill={silver} stroke="none" />
        <Path d="M54 183L60 186L63 182M68 184L72 182M73 186L76 184" fill="none" stroke="#526982" />
        <Path
          d="M21 98Q18 91 27 82L62 91L74 126Q81 135 76 145L68 178L69 182Q58 185 50 181L52 176Q51 153 56 142L54 138L55 135L33 108"
          fill="#213D55"
        />
        <Path
          d="M28 97Q40 110 61 115L73 134L66 133L72 138L58 177L66 176L76 139L73 129L60 92Z"
          fill="#11273A"
          stroke="none"
        />
        <Path
          d="M26 94L38 98L62 134L55 131L33 108ZM60 140L66 143Q56 161 56 175L52 177L55 153Z"
          fill="#526E84"
          stroke="none"
        />
        <Path d="M31 97L46 101M57 137L66 140" fill="none" stroke="#637C8F" strokeWidth={1.6} />
        {/* Far arm and gloved hand */}
        <Path d="M76 47L90 50L97 70L96 93L88 96L84 75L74 61Z" fill={skin} />
        <Path
          d="M77 51L88 59L92 75L92 94L88 94L83 73Z"
          fill="#4F221E"
          fillOpacity={0.4}
          stroke="none"
        />
        <Path d="M85 85L97 84L97 93L101 98L95 108L86 101L84 93Z" fill={white} />
        <Path d="M85 90L96 89" stroke="#647B89" />
        {/* Neck, jaw and cap in profile */}
        <Path d="M61 30L77 14L103 23L100 29L102 35L99 35Q95 44 92 44L83 39L77 46Z" fill={skin} />
        <Path
          d="M65 29L78 21L101 27L99 32L92 29L87 30L83 34L92 43L83 38L79 42Z"
          fill="#55271A"
          fillOpacity={0.36}
          stroke="none"
        />
        <Path d="M72 17L96 20L92 31L88 26Q82 23 84 32L82 33L73 28L71 24Z" fill="#3F3028" />
        <Path d="M73 13Q94 17 114 32Q115 36 101 31L92 26L74 20Z" fill="#182E43" />
        <Path d="M71 16Q74 2 89 4Q105 6 106 22L116 33Q110 33 101 27Q87 19 71 16Z" fill={white} />
        <Path d="M72 15Q78 4 87 6Q81 8 80 14L99 24L83 19Z" fill={silver} stroke="none" />
        <Path d="M94 20L98 11L105 17L98 17L96 21Z" fill={ink} stroke="none" />
        <Path d="M96 30L98 31" />
        {/* Belt, polo and collar */}
        <Path d="M26 80L63 90L62 98L24 89Z" fill={ink} />
        <Path d="M34 85L33 92M55 91L54 97" stroke="#58758C" strokeWidth={3} />
        <Path
          d="M62 25Q46 25 37 44Q29 60 24 76L26 79L24 83L61 93L64 89L62 85L74 69L79 62L93 57Q90 39 79 34Z"
          fill={color}
        />
        <Path
          d="M25 81L49 84L33 73L53 78L44 64L56 69L64 44L76 39L89 50L92 57L77 62L61 84L63 89L60 92Z"
          fill={shade}
          stroke="none"
        />
        <Path
          d="M28 72Q43 25 59 28L65 33Q51 33 44 46L50 45Q38 51 28 72Z"
          fill={white}
          fillOpacity={0.48}
          stroke="none"
        />
        <Path d="M60 26L67 21L82 36L79 43Q69 31 60 26Z" fill={shade} strokeWidth={1.5} />
        <Path d="M64 25L77 36" stroke={color} strokeWidth={3} />
        {/* Clubheads share a contact point, including in the mirrored view. */}
        <Path d="M83 85L144 183" strokeWidth={5} />
        <Path d="M83 85L144 183" stroke={head === 'wood' ? silver : white} strokeWidth={2.4} />
        <Path d="M83 85L102 116" strokeWidth={6.5} />
        {head === 'wood' ? (
          <>
            <Path
              d="M138 174Q143 165 155 169Q160 173 158 184Q146 189 139 184Q136 180 138 174Z"
              fill="#172E42"
            />
            <Path
              d="M139 176Q146 166 155 172L156 177Q147 173 139 179Z"
              fill={silver}
              stroke="none"
            />
            <Path d="M141 182Q147 184 153 182" stroke={c.gold} />
          </>
        ) : head === 'putter' ? (
          <Path d="M138 179H158V186H138Z" fill={silver} />
        ) : (
          <>
            <Path d="M140 179L153 175Q160 175 158 184L144 186Z" fill="#546B7C" />
            <Path d="M144 180L155 177" stroke={white} strokeWidth={2.4} />
          </>
        )}
        {/* Near sleeve, forearm and trailing hand over the grip */}
        <Path
          d="M62 61L77 57L82 78L95 98Q101 99 102 102L104 107Q103 111 98 112L93 110Q90 108 89 103L70 85Q67 82 66 77Z"
          fill={skin}
        />
        <Path
          d="M63 63L76 61L78 67L70 70L72 81L91 102L94 109L90 105L68 81Z"
          fill="#542314"
          fillOpacity={0.37}
          stroke="none"
        />
        <Path
          d="M97 102L102 105M97 108L101 110"
          stroke="#693125"
          strokeOpacity={0.52}
          strokeWidth={1.4}
        />
        <Path d="M77 69L81 80L92 95" stroke={white} strokeOpacity={0.45} fill="none" />
        <Path d="M58 48Q60 34 72 38Q81 40 81 62L62 68L57 54" fill={color} strokeWidth={1.6} />
        <Path d="M60 47Q64 35 73 40L77 44Q69 40 64 53Z" fill={white} opacity={0.44} stroke="none" />
        <Path d="M58 48L67 61L80 58L80 62L63 67Z" fill={shade} stroke="none" />
        <Path d="M64 64L79 60" stroke={white} strokeOpacity={0.62} strokeWidth={2} />
      </G>
    </Svg>
  );
});

export function CourseGolfer({ club, ...anchor }: GolferAnchor & { club?: string }) {
  const { left, top, flip } = golferPlacement(anchor);
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left, top, transform: [{ scaleX: flip ? -1 : 1 }] }}
    >
      <Golfer size={anchor.size} club={club} />
    </View>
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
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel={key === 'polo' ? 'Polo' : 'Skin tone'}
            style={{ flexDirection: 'row', flexWrap: 'wrap' }}
          >
            {(key === 'polo' ? polos.map((p) => p.color) : tones).map((color, i) => (
              <Tap
                key={color}
                haptic={look[key] !== i}
                accessibilityLabel={
                  key === 'polo' ? polos[i]!.name + ' polo' : 'Skin tone ' + (i + 1)
                }
                accessibilityRole="radio"
                aria-checked={look[key] === i}
                accessibilityState={{ checked: look[key] === i }}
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
