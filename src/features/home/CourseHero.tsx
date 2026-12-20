import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Image, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGame } from '@/services/GameProvider';
import { Brand } from '@/ui/Brand';
import { Gold, Tap, Txt, styles } from '@/ui/components';
import { ArrowRight, UserRound } from '@/ui/icons';
import { photos } from '@/ui/photos';
import { colors as c, space } from '@/ui/theme';
import { defaultCard, layout } from '../play/yardages';
import { CoursePortrait } from '../terrain/OverheadPhoto';
import { mapHoles } from '../terrain/land';
import { courseFor } from '../play/golf';

export function CourseHero() {
  const {
    data: { active, profile },
  } = useGame();
  const { top } = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const card = active ? active.card : (profile?.home ?? defaultCard);
  const course = courseFor(card);
  const count = active?.length ?? 18;
  return (
    <View>
      <View style={{ backgroundColor: c.navy }}>
        {active || card?.version !== defaultCard.version ? (
          <CoursePortrait hole={mapHoles(card)[active?.index ?? 0]!} />
        ) : (
          <Image
            source={photos.home}
            resizeMode="cover"
            accessible={false}
            style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
          />
        )}
        <LinearGradient
          style={StyleSheet.absoluteFill}
          colors={['#040C15EA', '#040C1577', '#040C1500', '#04101B12', '#08131DC4', c.navy]}
          locations={[0, 0.18, 0.34, 0.49, 0.81, 1]}
        />
        <View
          style={{
            paddingHorizontal: space.gutter,
            paddingTop: Math.max(top, 14),
            paddingBottom: 14,
          }}
        >
          <View style={styles.between}>
            <Brand />
            <Tap
              accessibilityLabel="Golfer profile"
              onPress={() => router.push('/profile')}
              style={{ alignItems: 'center', justifyContent: 'center' }}
            >
              <View style={s.avatar}>
                {profile ? (
                  <Txt color={c.lightGold} variant="strong" maxFontSizeMultiplier={1.25}>
                    {Array.from(profile.name)[0]?.toUpperCase()}
                  </Txt>
                ) : (
                  <UserRound size={19} color={c.lightGold} />
                )}
              </View>
            </Tap>
          </View>
          <View style={{ height: Math.min(width * 0.41, height * 0.205, 200) }} />
          <View style={[styles.row, { gap: 10 }]}>
            <View style={{ width: 22, height: 1, backgroundColor: c.gold }} />
            <Txt variant="label" color={c.lightGold} style={s.label}>
              {active ? 'IN PROGRESS' : 'HOME COURSE'}
            </Txt>
          </View>
          <Txt
            variant="hero"
            accessibilityRole="header"
            style={{
              marginTop: -2,
              marginBottom: 5,
              fontSize:
                course.name.length > 12 ? Math.min(44, (width - 2 * space.gutter) / 7.7) : 44,
            }}
            adjustsFontSizeToFit
            numberOfLines={1}
          >
            {course.name}
          </Txt>
          <Txt variant="caption" style={{ fontSize: width < 360 ? 12.5 : 14, fontFamily: 'Body' }}>
            {course.location} · {count} holes · Par {layout(count, card).par}
            {card && (active || profile) ? ' · ' + card.tee + '\u00a0tees' : ''}
          </Txt>
        </View>
      </View>
      <Tap
        style={s.action}
        onPress={() => (active ? router.push('/active-round') : router.navigate('/play'))}
      >
        <Gold />
        <Txt variant="strong" color={c.navy} style={{ fontSize: 16, flex: 1 }}>
          {active ? 'Resume round · Hole ' + (active.index + 1) : 'Start round'}
        </Txt>
        <View>
          <ArrowRight color={c.navy} size={22} />
        </View>
      </Tap>
    </View>
  );
}
const s = StyleSheet.create({
  avatar: {
    backgroundColor: c.overlay,
    width: 36,
    height: 36,
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: c.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    letterSpacing: 2.4,
    textShadowRadius: 4,
    textShadowColor: '#000',
    textShadowOffset: { width: 0, height: 1 },
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: space.gutter,
    overflow: 'hidden',
    borderRadius: 10,
    paddingHorizontal: 20,
    minHeight: 49,
    paddingVertical: 9,
    gap: 8,
    backgroundColor: c.gold,
  },
});
