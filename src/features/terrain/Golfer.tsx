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
  golferSize,
  type CourseMarker,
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
      {/* A staggered stance, viewed from behind the trail shoulder. */}
      <G fill="#061E1A">
        <Path d="M4 190L60 166L104 172L136 186L44 197Z" opacity={0.24} />
        <Ellipse cx={26} cy={193} rx={23} ry={4} opacity={0.62} />
        <Ellipse cx={81} cy={175} rx={21} ry={4} opacity={0.6} />
        <Ellipse cx={149} cy={186} rx={11} ry={3} opacity={0.62} />
      </G>
      <G stroke={ink} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round">
        {/* Lead foot, flexed knee and tapered trousers */}
        <Path d="M64 160L78 159Q81 166 96 168Q102 170 99 175Q80 179 62 174Z" fill={white} />
        <Path d="M64 167L78 172L97 171M81 166L85 169" stroke={silver} fill="none" strokeWidth={3} />
        <Path
          d="M37 91L60 92Q64 108 75 123Q79 127 77 137L79 158L81 163Q73 167 62 164L63 159L58 135L34 110Z"
          fill="#122A40"
        />
        <Path
          d="M54 103L74 125L73 130L66 128L73 134L75 157L70 161L65 134L51 116Z"
          fill="#35556E"
          stroke="none"
        />
        <Path d="M60 136L68 132M64 159L72 158" stroke="#567084" strokeWidth={1.6} />
        {/* White spikes and weight over the inside of the trail foot */}
        <Path
          d="M10 176L25 177L29 182Q33 185 42 186Q48 188 45 193Q28 197 6 192L6 186Z"
          fill={white}
        />
        <Path d="M8 182L17 189L28 187L41 190L43 192L9 191Z" fill={silver} stroke="none" />
        <Path d="M17 181L23 186L27 182M29 186L32 184M34 188L37 186" fill="none" stroke="#506E82" />
        <Path
          d="M20 85L57 94L54 107L43 137Q43 143 39 148L28 174L29 180Q21 184 7 179L10 174L17 139L15 108Q13 95 20 85Z"
          fill="#25435C"
        />
        <Path
          d="M55 96L53 111L41 140L30 142L37 146L24 173L15 177L26 178L9 179L14 172L25 143L25 137L30 114L21 108L37 106Z"
          fill="#11283C"
          stroke="none"
        />
        <Path
          d="M21 91L37 95L22 98L24 116L21 136L17 108Q16 98 21 91ZM19 141L31 139L21 146L12 174Z"
          fill="#557289"
          stroke="none"
        />
        <Path d="M23 100L38 103M17 174L25 175" stroke="#8094A4" strokeWidth={1.8} />
        <Path d="M22 81L62 90L59 100L18 90Z" fill={ink} />
        <Path d="M27 86L26 91M45 90L44 95" stroke="#8495A2" strokeWidth={3} />
        <Path d="M53 91L62 93L60 99L51 97Z" fill={c.gold} strokeWidth={1.2} />
        {/* Lead arm reaches straight down to the gloved hand. */}
        <Path d="M72 43L91 47L99 71L98 93L88 95L86 75L74 61Z" fill={skin} />
        <Path d="M78 58L94 66L93 90L89 91L86 73Z" fill="#431F1B" opacity={0.4} stroke="none" />
        <Path d="M75 36Q93 36 97 61L81 67L70 50Z" fill={shade} />
        {/* Neck and jaw under the visor */}
        <Path d="M63 34L77 14L103 24L102 31L105 37L101 37L96 46Q94 48 84 42L79 50Z" fill={skin} />
        <Path
          d="M69 28L80 24L102 30L97 34L91 31L85 37L96 45L85 41L78 45Z"
          fill="#572920"
          opacity={0.44}
          stroke="none"
        />
        <Path d="M71 14L93 21L90 29Q85 24 84 31L81 34L72 29Z" fill="#362A24" />
        <Path d="M89 28L103 31L100 35L96 34L95 31Z" fill={ink} strokeWidth={1.3} />
        <Path d="M71 17Q89 15 110 29L118 35Q108 35 100 30L82 24Z" fill="#173047" />
        <Path d="M69 17Q72 2 89 4Q104 5 106 22L118 33Q110 32 99 25Q86 19 69 17Z" fill={white} />
        <Path d="M71 16Q75 5 88 5Q81 9 81 16L101 25Q83 18 71 16Z" fill={silver} stroke="none" />
        <Path d="M91 18L94 9L102 16L95 15L94 19Z" fill={ink} stroke="none" />
        {/* Polo with a turned collar, shoulder yoke and sleeve piping */}
        <Path
          d="M62 25Q46 24 34 46L21 70L21 76L17 82Q32 89 61 93L65 87L64 80L76 67L87 50Q86 39 73 31Z"
          fill={color}
        />
        <Path
          d="M19 81L42 82L29 74L48 78L37 65L52 70L50 47L65 33L84 43L84 54L72 72L61 81L63 87L60 92Q38 89 19 81Z"
          fill={shade}
          stroke="none"
        />
        <Path
          d="M24 68Q39 28 57 28L62 33Q52 34 42 44L49 43Z"
          fill={white}
          opacity={0.54}
          stroke="none"
        />
        <Path
          d="M35 49Q47 37 58 37M25 77L40 80"
          stroke={white}
          strokeOpacity={0.48}
          fill="none"
          strokeWidth={2}
        />
        <Path d="M58 26L65 20Q77 28 83 41L74 37L70 43Z" fill={shade} strokeWidth={1.6} />
        <Path d="M61 25L66 23L77 34Z" fill={white} stroke="none" />
        {/* All clubs meet the same ball just beyond the right edge. */}
        <Path d="M82 84L145 183" strokeWidth={6} />
        <Path d="M82 84L145 183" stroke={white} strokeWidth={2.8} />
        <Path d="M82 84L105 119" strokeWidth={7} />
        <Path d="M102 117L106 115" stroke={c.gold} />
        {head === 'wood' ? (
          <>
            <Path d="M137 176Q140 166 154 168Q161 171 158 184Q149 189 139 184Z" fill="#14283C" />
            <Path
              d="M139 176Q147 166 156 172L156 176Q145 173 139 179Z"
              fill={silver}
              stroke="none"
            />
            <Path d="M142 182Q148 184 154 181" stroke={c.gold} />
          </>
        ) : head === 'putter' ? (
          <Path d="M138 178H158V186H138Z" fill={silver} />
        ) : (
          <>
            <Path d="M140 179L154 174Q160 175 158 184L144 186Z" fill="#516A7C" />
            <Path d="M144 180L155 177" stroke={white} strokeWidth={2.8} />
          </>
        )}
        <Path d="M86 85L99 85L98 94L102 99L97 106L87 103L83 97Z" fill={white} />
        <Path d="M86 90L97 90M87 95L94 100" stroke="#90A4B1" strokeWidth={2.5} />
        {/* Trail elbow and hand wrap over the grip. */}
        <Path
          d="M54 60L72 55L76 77L94 97Q101 99 104 107Q106 112 99 114L92 111L87 104L61 85Q57 81 54 60Z"
          fill={skin}
        />
        <Path
          d="M56 65L71 61L70 68L63 71L66 81L89 103L95 111L87 103L61 84Z"
          fill="#482015"
          fillOpacity={0.42}
          stroke="none"
        />
        <Path d="M75 77L90 94M98 103L101 106" fill="none" stroke={white} strokeOpacity={0.5} />
        <Path
          d="M94 104L98 110M98 103L102 108"
          stroke="#612D21"
          strokeOpacity={0.5}
          strokeWidth={1.4}
        />
        <Path d="M52 47Q55 31 67 36Q77 39 78 59L54 67L50 55" fill={color} strokeWidth={1.8} />
        <Path d="M53 48Q56 34 67 38L72 43Q60 39 56 55Z" fill={white} opacity={0.52} stroke="none" />
        <Path d="M51 52L60 60L76 54L77 59L55 66Z" fill={shade} stroke="none" />
        <Path d="M54 62L76 55" stroke={white} strokeOpacity={0.85} strokeWidth={3} />
      </G>
    </Svg>
  );
});

export function CourseGolfer({ club, ...anchor }: CourseMarker & { club?: string }) {
  const size = golferSize(anchor);
  const { left, top, flip } = golferPlacement({ ...anchor, size });
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left, top, transform: [{ scaleX: flip ? -1 : 1 }] }}
    >
      <Golfer size={size} club={club} />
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
